Blog.post('pysteambridge', String.raw`
---
subtitle: Building a lightweight Steamworks wrapper for PixelRift using \`ctypes\`.
---

![PySteamBridge logo](../assets/img/pysteambridge_highres.png) {.post-hero .logo width=256 height=128}

When I started integrating Steam into PixelRift, I needed a few basic features: achievements, ownership verification, the Steam overlay, and access to the player’s Steam display name and ID. {.lead}

Since PixelRift is built using pygame, I needed a way to access the Steamworks SDK from Python. Unfortunately, Valve doesn’t provide an official Python SDK.

One of the existing solutions is SteamworksPy, which uses a C++ shim to communicate with the Steamworks SDK. It works, but it adds an extra compilation step and needs a compatible build for the SDK and target platform.

For PixelRift, I wanted something simpler. I didn’t really like the idea of maintaining a compiled C++ dependency just to make a few Steam API calls from Python.

So I built \`pysteambridge\`, a lightweight Python wrapper that talks directly to Valve’s redistributable binary using \`ctypes\`. Using it looks something like this:

~~~
from pysteambridge import STEAMWORKS

api = STEAMWORKS()
api.initialize()
api.UserStats.SetAchievement("ACH_FOREST_CLEAR")
api.UserStats.StoreStats()
~~~

No external Python dependencies or extra compilation steps are needed.

## How It Works

The Steamworks SDK is mainly a C++ API. Calling C++ methods directly through Python’s \`ctypes\` is difficult because of things like name mangling and compiler-specific virtual table layouts.

While looking through the SDK, though, I found that \`steam_api64.dll\` also exposes a flat C API. Basically, every Steamworks method has a matching C function that takes the interface pointer as its first argument.

~~~
// C++ API
SteamUserStats()->SetAchievement("ACH_FOREST_CLEAR");

// Flat C API
SteamAPI_ISteamUserStats_SetAchievement(void *self, const char *name);
~~~

Since \`ctypes\` can call C functions directly, I could use these functions without writing a separate C++ wrapper.

~~~
_fn = dll.SteamAPI_ISteamUserStats_SetAchievement
_fn.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
_fn.restype = ctypes.c_bool

_fn(iface, b"ACH_FOREST_CLEAR")
~~~

That became the basis of the whole library.

## Handling Different SDK Versions

One complication I ran into was that Steamworks interface accessors are versioned. For example:

~~~
SteamAPI_SteamUserStats_v013
SteamAPI_SteamUser_v023
SteamAPI_SteamFriends_v018
~~~

Hardcoding these names would tie the library to one particular SDK version. If someone swapped in a different version of the DLL, some functions might not be there anymore.

Instead, I keep a list of supported accessor versions for each interface and check which ones exist in the loaded DLL.

~~~
_USER_STATS_ACCESSORS = (
    "SteamAPI_SteamUserStats_v013",
    "SteamAPI_SteamUserStats_v012",
    "SteamAPI_SteamUserStats_v011",
)

def _resolve(dll, names):
    for _n in names:
        _fn = getattr(dll, _n, None)
        if _fn is not None:
            return _fn, _n
    return None, None
~~~

This lets the library work with several supported SDK versions without anyone having to edit the source code.

I also had to account for changes to Steam’s initialization function. Starting with SDK 1.59, \`SteamAPI_Init\` became an inline helper, and \`SteamAPI_InitFlat\` became the exported function used for initialization. The newer function also provides an error buffer, which makes debugging failed initialization a lot easier.

~~~
_res = int(_fn(_err_buf))

if _res != 0:
    raise SteamNotRunningException(
        f"SteamAPI_InitFlat failed (result={_res}): "
        f"{_err_buf.value.decode('utf-8', errors='ignore')}"
    )
~~~

Instead of just knowing that initialization failed, I now get a useful explanation straight from Steam.

## Organizing the Interfaces

I wanted to avoid writing repetitive \`ctypes\` declarations for every Steamworks function. So each interface is a small class with a function prefix and a table of function signatures.

~~~
class _UserStats(_Interface):
    _PREFIX = "SteamAPI_ISteamUserStats_"

    _BINDINGS = (
        ("SetAchievement",     [_CHARP], _BOOL),
        ("ClearAchievement",   [_CHARP], _BOOL),
        ("StoreStats",         [], _BOOL),
        ("GetNumAchievements", [], _U32),
        ("GetAchievement",     [_CHARP, ctypes.POINTER(_BOOL)], _BOOL),
    )

    def SetAchievement(self, name):
        return self._bool("SetAchievement", _cstr(name))
~~~

The base class automatically adds the interface pointer to each function signature and handles the binding. I also added helper methods for the different return types, like \`_bool\`, \`_int\`, \`_str\`, \`_bytes\` and \`_void\`, which keeps each method short.

Right now, the library supports eight Steamworks interfaces:

- UserStats
- User
- Friends
- Apps
- Utils
- Music
- Screenshots
- RemoteStorage (which also gives access to Steam Cloud file operations)

## Making Steam Optional

PixelRift needs to run outside Steam too, especially during development. I didn’t want to scatter Steam availability checks all over the game’s code, because that would quickly get hard to maintain.

Instead, the interfaces are designed to return safe default values when Steam isn’t available.

~~~
def _call(self, name, *args, default=None):
    if self._iface is None:
        return default
    ...
~~~

When the wrapper is created, its interfaces start out with no active Steam interface pointers. These get replaced with valid pointers once initialization succeeds. That means calling a method on an unavailable interface won’t crash the game straight away.

Initialization itself is the exception. If it fails, it raises an exception so the game can decide how to handle it.

## A Small Detail with Achievements

One of the more interesting problems I ran into was reading achievement states.

Steam’s \`GetAchievement\` function returns a boolean saying whether the call succeeded. The actual achievement state comes back through a separate output parameter. Those are two different pieces of information, so I decided to represent them with three possible return values:

- \`True\`: the achievement is unlocked.
- \`False\`: the achievement is locked.
- \`None\`: the achievement state isn’t known yet.

~~~
def GetAchievement(self, name):
    _flag = _BOOL(False)

    _ok = self._call(
        "GetAchievement",
        _cstr(name),
        ctypes.byref(_flag),
        default=None
    )

    if not _ok:
        return None

    return bool(_flag.value)
~~~

This matters because Steam’s achievement data might not be available right after initialization.

PixelRift syncs its local achievement data with Steam, including revoking achievements when it needs to. Treating an unknown state as “locked” could mess up that sync and even remove achievements by mistake. Returning \`None\` lets the game tell the difference between an achievement that’s locked and one whose state just isn’t available yet.

:::callout Why it matters
Something as small as picking a return type decides whether a player keeps or loses an achievement they earned.
:::

## Loading the DLL

Finding the Steamworks DLL seemed simple at first. During development, it can just sit next to the Python package. Things get trickier once the game is packaged into an executable, because different packaging tools put bundled files in different places:

- PyInstaller’s onedir mode can put files inside \`_internal\`.
- PyInstaller’s onefile mode extracts files into a temporary folder you can reach through \`sys._MEIPASS\`.
- Nuitka standalone builds can put bundled files next to the executable.
- Running straight from source uses the package directory.

To cover all of these, the library searches several places: the package directory, its parent directory, the working directory, the executable’s directory, and \`_MEIPASS\` when it exists.

If the DLL still can’t be found, the exception lists every path it checked. That makes packaging problems much easier to track down, especially when the game works perfectly on my machine but fails somewhere else.

## Staying Compatible with SteamworksPy

I also wanted switching over from SteamworksPy to be fairly painless. So I kept the method names, argument order, interface structure and exception names the same as SteamworksPy for everything the library supports.

I added a separate \`steamworks\` package that re-exports the library, too:

~~~
from steamworks import STEAMWORKS

# Or import directly
from pysteambridge import STEAMWORKS
~~~

Both imports give you the same implementation. A few exception classes are only there for compatibility, even though the library itself doesn’t raise them right now.

## Current Limitations

The library doesn’t cover the whole Steamworks SDK. Matchmaking, Workshop, Steam Input, microtransactions and leaderboards aren’t supported yet.

Many of those features rely on asynchronous callbacks and call results. Supporting them properly would mean implementing Steam’s manual callback dispatch through the \`SteamAPI_ManualDispatch_*\` functions. Some asynchronous operations can be started right now, but their results aren’t handled.

PixelRift doesn’t need any of those features at the moment, so I left them out rather than ship things I couldn’t properly test or use.

## How PixelRift Uses It

PixelRift currently uses the library for three main things.

### Ownership verification and initialization

The PixelRift build on Steam uses \`restart_app_if_necessary\` to make sure the game is launched through Steam when it has to be. It also uses \`BIsSubscribed\` to verify that the player owns the game. If Steam can’t be initialized and ownership can’t be verified, the Steam build won’t launch.

### Achievement syncing

PixelRift has ten Steam achievements, and PySteamBridge lets the game keep achievement progress in sync between Steam and its local save data.

### Player information

The library gets the player’s Steam display name and Steam ID, which PixelRift’s account system uses.

All of this is controlled by a build flag, so development and non-Steam builds can run without the Steamworks library or DLL at all.

## What I Learned

The biggest takeaway was how useful it is to dig into an SDK yourself before reaching for an existing wrapper. I honestly expected Steam integration to need some C++ work. A bit of research into the flat C API meant I could skip that completely.

I also learned a lot about keeping things compatible across SDK versions, handling unavailable interfaces, dealing with asynchronous data, and packaging native libraries alongside Python executables. The achievement sync problem was the most interesting part, because something as simple as choosing a return type could have a real effect on player data.

\`pysteambridge\` is now over a thousand lines of pure Python, with no dependencies outside the standard library. For now it’s a public GitHub repository rather than a PyPI package. It does everything I currently need from Steamworks, and I can extend it as PixelRift grows.

## Project Snapshot

:::snapshot
Project: PySteamBridge
Type: Python wrapper for the Steamworks SDK
Technology: Python, ctypes, Steamworks flat C API
Size: 1,000+ lines, standard library only
Used In: [PixelRift](/blog/pixelrift)
Source: [GitHub](https://github.com/AniGamer-YT/PySteamBridge)
:::

:::cta Open source
## PySteamBridge is public on GitHub.

=> [View on GitHub →](https://github.com/AniGamer-YT/PySteamBridge)
=> [More Articles](/blog/)
:::
`);
