Blog.post('pixelrift', String.raw`
---
subtitle: How a small idea turned into a full 2D pixel-art platformer, made in Python and Pygame and on its way to Steam.
---

![PixelRift title art over forest, desert, polar and cave scenery](../assets/img/pixelrift.jpg) {.post-hero .pixel width=460 height=215}

**PixelRift** is an indie 2D pixel-art platformer I’ve been making. The idea is simple. It starts out feeling like the classic platformers everyone knows, and then it slowly throws harder mechanics, places and obstacles at you. {.lead}

It began as a small experiment to see if I could make a game at all. It kept growing. By now I’ve had to deal with **coding the gameplay, building levels, drawing the art, setting up player accounts, adding accessibility options, testing, and figuring out how to publish on Steam**.

Somewhere along the way I realised that making the game fun was only half the work. The other half was everything around it, the stuff you need before a folder full of code and sprites becomes something people can actually download and play.

## The Idea

At its heart PixelRift is about exploring, moving well and getting through levels that keep getting harder.

The first levels are pretty basic platforming. After that, new environments, enemies, hazards and mechanics start showing up.

I really wanted the progression to feel like it means something. I didn’t want later levels to just give enemies more health or make the jumps longer. So instead they mix mechanics together in new ways, and you have to use what you’ve already learned differently.

That made me think a lot about the order I introduce things in, how a player picks each one up, and how I can combine them later to make tougher challenges.

## Making the Levels

The game is split into a run of environments, and each one is harder than the last.

The early ones, the **Forest, Desert and Polar regions**, teach you the basic movement and platforming.

After those come the **Swamp, Volcano, Ocean and Sky**, and then the really tough areas: the **Crystal Caverns, Clockwork Factory and Shadow Stronghold**.

I didn’t want any of them to be the same level with new colours. Each one should actually play differently.

Levels mix up hazards, enemies, moving platforms, gravity-changing mechanics, bounce pads and other obstacles. I also used parallax backgrounds, lighting and little animations in the scenery so every region has its own look.

The tricky part is keeping each new place fresh while the controls stay the same, so the player never feels lost.

## Gameplay and Systems

I quickly found out that a game needs a lot more than a character who can run and jump.

Here’s what PixelRift needed, and most of these depend on each other:

- Player movement, physics and collision detection
- Enemy behaviour and boss encounters
- Level progression and difficulty
- Environmental hazards
- Gravity mechanics and bounce pads
- Collectibles, coins and gems
- Player settings and accessibility options
- Audio and music
- Animation and visual effects
- Death effects and player feedback
- Account-related functionality
- Save and progression systems
- Game distribution and update management

The thing that surprised me most was how fast small features get tangled up with each other.

Say I add a new movement mechanic. It doesn’t just change the player code. It can mess with the shape of levels, where enemies go, animation timing, collisions, accessibility, testing and how hard everything is.

So I had to get used to thinking about how the whole game fits together, not just one piece at a time.

## Why Python and Pygame

I’m making PixelRift in **Python and Pygame**.

Pygame is a lot more bare-bones than the big commercial engines. Loads of things an engine would normally hand you, I had to design and code myself.

That meant writing my own game loop, plus handling rendering, sprites, collisions, input, animation states, level logic and the rest of the gameplay code.

Honestly, that ended up being a good thing.

Since I couldn’t lean on an engine to do it all for me, I had to properly understand how the parts of a 2D game work together under the hood.

It’s made the project a mix of real programming and creative design, which is what I enjoy most.

## Enemies and Bosses

I built each enemy around the level it lives in. I didn’t want them to be generic obstacles you could swap anywhere.

Each region has its own enemy types, movement patterns and attacks. Some enemies just come at you. Others are there to mess with the platforming, or to make you change the way you move through the level.

Bosses were harder to get right.

A boss should be tough, but it shouldn’t feel random or unfair. The attacks have to be clear enough that you can spot the pattern, react to it and get a bit better every time you try.

To pull that off, the animations, attack timing, movement, the way the boss interacts with the level and the visual feedback all have to line up.

That boss work kept bringing me back to one rule I tried to stick to the whole time:

:::callout A rule I kept coming back to
**The game should be hard because you’re still learning the mechanics, and never because it confused you.**
:::

## Keeping the Art Consistent

Pixel art looks easy when you see it from far away.

Keeping it all consistent across a whole game is a lot harder than I expected.

Coins, gems, enemies, backgrounds, menus and effects all have to look like they came from the same game.

Even the in-game coin made me stop and think. Could you read it easily? What should the symbol on it be? Would it work for players with accessibility needs? And could it end up looking too much like real money by accident?

So I kept going round the same loop:

:::flow Asset design cycle
- Design
- Test in-game
- Evaluate
- Refine
:::

A sprite could look great on its own and then look wrong once I dropped it into a real level.

So I got into the habit of always testing art inside the game before calling it done.

## Accessibility and How It Feels to Play

I’ve also spent a lot of time thinking about how different people will experience the game.

You can’t just tack accessibility on at the end as one switch in the settings.

I had to separate the settings that are real accessibility features from the ones that are just gameplay or visual preferences.

And how the game feels isn’t only about the gameplay.

The menus, signing up for an account, error messages, logging in, visual feedback and the settings screens all make a difference to whether the game feels finished.

I used to mostly ask myself:

*“Does the game work?”* {.question}

Now I ask:

*“Does the player understand what is happening?”* {.question}

They sound similar, but the answers can be really different.

## Accounts and the Backend

At some point PixelRift stopped being only a game that runs on your own computer.

Adding player accounts meant I had to think about backend stuff like logging in and verifying email addresses. I tried out **Firebase** for authentication, and ran into the problems of getting verification emails to arrive reliably and sending my own custom emails.

This was a whole different kind of problem from anything else in the game.

You’d think a platformer is all graphics and physics. Once you add accounts and online features, though, you suddenly have to care about authentication, stopping abuse, privacy and keeping the service running, and those become part of how the whole thing is built.

It showed me how fast a game can go from one program on your computer to something that depends on several different technologies and services.

## Getting Ready for Steam

Some of the most useful stuff I’ve learned is what happens after you **finish a build** and before you can actually **ship it**.

I’m getting PixelRift ready to release on Steam, and that came with its own set of steps:

:::flow Steam release pipeline
- Game build
- Depot upload
- SteamPipe build
- Branch configuration
- Internal testing
- Store configuration
- Review
- Release
:::

I had to learn about build branches, depots, internal testing, store art, library capsules, submitting a demo and what Steam requires before release.

There was also the boring (but important) side of releasing anything, like writing Terms of Service and a Privacy Policy, following the rules for online content and handling player data properly.

Making the game was one big job. Getting it out to players turned out to be a separate problem I had to solve on top of that.

## Trying, Failing and Fixing

The biggest habit PixelRift taught me is to keep iterating.

Hardly anything works perfectly the first time.

A mechanic can work fine and still feel clunky to play. A sprite can look nice by itself and then be hard to see on a certain background. A menu can technically do its job and still confuse people.

So most of my time goes into this loop:

:::flow Iteration loop
- Build
- Test
- Find problems
- Improve
- Test again
:::

Sometimes that just means fixing a bug. Other times I end up rethinking a decision I made much earlier.

Working out when to keep tweaking an idea and when to throw it out and start over is something I’m still getting better at.

## What I Learned

PixelRift ended up teaching me way more than just programming.

I had to switch between a lot of different jobs, often in the same week:

- **Software Engineering:** writing gameplay code where lots of parts depend on each other, and keeping it working.
- **Game Design:** balancing the mechanics and difficulty, and making sure the player gets clear feedback.
- **Product Design:** thinking about everything a player goes through from start to finish, not just one feature at a time.
- **Visual Design:** keeping one pixel-art style across every environment and the menus.
- **Backend Engineering:** hooking up authentication and getting the online features working.
- **DevOps and Distribution:** moving builds through testing and up to Steam.
- **Testing and Iteration:** finding what’s wrong and fixing it, over and over, in the mechanics, the art and the menus.

If I had to pick one lesson, it’s that making a game is mostly about getting lots of pieces to fit.

The code, art, music, backend and the way the game feels can each be fine on their own and still fall apart once you put them together.

Getting all of it to work **together** is the hard part.

## Follow PixelRift

If you want to see how it’s going, I post dev updates, gameplay previews and news here as I get closer to release.

<div class="social-btns">
<a class="social-btn steam" href="https://store.steampowered.com/app/4846670/PixelRift/" rel="noopener noreferrer" target="_blank">
<svg aria-hidden="true" fill="currentColor" viewbox="0 0 24 24"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z"></path></svg>
<span><small>Wishlist on</small>Steam</span>
</a>
<a class="social-btn discord" href="https://discord.com/invite/kE9Crzmahv" rel="noopener noreferrer" target="_blank">
<svg aria-hidden="true" fill="currentColor" viewbox="0 0 24 24"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"></path></svg>
<span><small>Join the</small>Discord</span>
</a>
<a class="social-btn youtube" href="https://www.youtube.com/@AniGamer-fe4lz" rel="noopener noreferrer" target="_blank">
<svg aria-hidden="true" fill="currentColor" viewbox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"></path></svg>
<span><small>Watch on</small>YouTube</span>
</a>
</div>

## Closing Thoughts

When I started, all I wanted was to make a platformer.

Since then I’ve ended up going through nearly every step of taking something from an idea to a real release.

I’ve built levels, coded mechanics, made enemies, redrawn a lot of art, thought about accessibility, fought with authentication and got builds ready for Steam.

The main thing I’ve learned is that finishing something this big takes more than getting the code to run. You have to keep testing, keep changing things and keep deciding how dozens of separate parts should fit together.

There’s still stuff to build, balance and fix before it comes out.

I think that’s exactly why it’s the project I’ve learned the most from.

**I’m building it from the ground up, from the first line of code all the way to the Steam page.**

## Project Snapshot

:::snapshot
Project: PixelRift
Type: Independent 2D Pixel Platformer
Technology: Python, Pygame-CE, Firebase
Platform: Windows
Distribution: Steam
Steam App ID: 4846670
Status: In Development
Target Release: December 2026
:::

:::cta Coming December 2026
## PixelRift is releasing in December 2026! Stay tuned!

=> [Wishlist on Steam →](https://store.steampowered.com/app/4846670/PixelRift/)
=> [More Articles](/blog/)
:::
`);
