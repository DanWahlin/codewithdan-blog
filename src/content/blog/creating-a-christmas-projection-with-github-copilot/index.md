---
title: "Creating a Christmas Projection for My House Using the GitHub Copilot App"
date: 2026-12-17T12:58:10-07:00
categories:
  - "github-copilot"
  - "ai"
  - "video"
tags:
  - "github-copilot"
  - "copilot-app"
  - "hyperframes"
  - "javascript"
  - "animation"
  - "projection-mapping"
coverImage: "Not-a-Sound.jpg"
draft: false
---

I can honestly say I never thought I'd be discussing how an elf should pick up a Christmas present with GitHub Copilot. But, after watching him throw a present, disappear and then magically show up with another one, I knew that converting one of my ideas into reality was possible.

I had an area of our house that I thought would be fun to project a Christmas scene on. I wanted to see what it would look like with the Christmas lights on, so I took a picture and pasted it into the [GitHub Copilot app](https://github.com/features/ai/github-app). I used GTP-6.3 Astra for the model since it's really good at animation, creating graphics, and more.

Here's the picture I started with:

![The original nighttime photo showing two stucco walls, a large arched window, Christmas lights and the sloped roof on the right](/images/blog/creating-a-christmas-projection-with-github-copilot/house.jpg)

See the window in the middle? I wanted to project onto the stucco on either side of it but leave the window alone. There's not a whole lot of room on the left, the roof cuts into the wall on the right, and there's very little space above the window. So, what could I do with that?

It turns out the window ended up being one of my favorite parts of the animation. I'll show you why in a minute.

> **Note:** The videos in this post are simulations using the picture of the house. That's an important distinction since I definitely don't want to project a picture of my house onto my house. I'll talk more about that at the end.

## Getting Started

Here's my initial prompt:

> I have the following area of my house that I'd like to project a christmas scene on. For example, maybe the Grinch sneaking around. I'd like the walls to have the project, but not the actual window. Can you create an animation to simulate the projection. It needs to be very high quality and something that would be super cool for people to look at. Visually stunning, yet "clean" and not overly complicated. Multiple scenes might play over time. Let's start with a 2 minute animation. Questions?

The last word in the prompt was intentional. I had a general idea of what I wanted but hadn't figured out the story, what the artwork should look like, etc. Copilot came back with several questions and gave me options to choose from. Here are a few of the selections I made:

- A mischievous elf sneaks presents past the window
- Layered storybook scenery with soft shadows, icy blue snow, and warm gold light
- Simulate the projection on my photo
- Show me a few key scenes on my house before animating

That last one is something I'd definitely recommend doing. Here's one of the three images Copilot app came up with:

![The first storyboard scene, with the elf carrying a present on the left and a snow-covered cabin on the right](/images/blog/creating-a-christmas-projection-with-github-copilot/storyboard.png)

I could immediately see how big the elf would be, how much room he had to move around and how the colors looked with the lights that were already on the house. I went with the option to animate the two-minute loop.

## Is the Elf Walking Backwards?

Here are the first 35 seconds of the original animation. Keep an eye on the elf's feet. By the end of the clip he still hasn't made it to the other side of the window.

<video controls playsinline preload="none" width="100%" poster="/images/blog/creating-a-christmas-projection-with-github-copilot/01-first-preview.jpg" aria-label="First preview: the elf slowly crosses the left wall">
  <source src="/images/blog/creating-a-christmas-projection-with-github-copilot/01-first-preview.mp4" type="video/mp4">
</video>

_[Watch the first preview (35 seconds)](/images/blog/creating-a-christmas-projection-with-github-copilot/01-first-preview.mp4)_

I liked the overall look of it. The walk? Not so much. Here's part of the feedback I gave Copilot:

> The elf isn't walking right. Almost looks like he's walking backwards. He starts on the left and then takes too long to get over to the right. Maybe before going into the windows area he could walk behind the window and peek out to the left quickly. Then he quickly peeks out on the right side.

Here's the beginning of the next version:

<video controls playsinline preload="none" width="100%" poster="/images/blog/creating-a-christmas-projection-with-github-copilot/02-walk-and-toss.jpg" aria-label="Second preview: the elf peeks around the window and tosses a present">
  <source src="/images/blog/creating-a-christmas-projection-with-github-copilot/02-walk-and-toss.mp4" type="video/mp4">
</video>

_[Watch the revised walk and first toss (16 seconds)](/images/blog/creating-a-christmas-projection-with-github-copilot/02-walk-and-toss.mp4)_

Did you notice him peek back out on the left? That's what I meant earlier about the window. I initially spent time thinking about how to keep everything off of it. Now the elf had a place to hide.

There was still a minor detail to work out though. Watch what happens after he throws the present. I had to get him back to the left to pick up the next one. And once he did that, his arms did some interesting things as he turned around. At that point I could tell Copilot app to look at specific timestamps and it could focus on those specific areas of the animation.

## How Was the Video Created?

You may be wondering which AI video generation model I used to create the videos. In this case, Copilot app wrote code to do it. The first six versions actually ran in a browser. I captured clips from the first two saved HTML players for this post. The first full MP4 I had Copilot app render was version 7.

Here's how the different pieces fit together:

- **Python** generated the artwork using SVG. The different parts of a character (head, arms, boots, etc.) could be moved independently. The SVG artwork was converted to PNGs using [resvg](https://github.com/thx/resvg-js).
- **JavaScript and [HTML Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)** handled drawing the scene at a specific point in time. A mask defined where the animation could appear on the photo. The code also used differences in brightness in the photo to let some of the texture of the stucco show through.
- **[GSAP](https://gsap.com/) and [HyperFrames](https://github.com/heygen-com/hyperframes)** handled the video timeline and rendering the animation to an MP4.

One of the things I really liked about this approach was that the browser preview and the video used the same `paint()` function. Here's a small part of the code from `snow/index.html`:

```js
const clock = {time:0};
const timeline = gsap.timeline({paused:true});
timeline.to(clock,{time:120,duration:120,ease:'none',onUpdate:()=>paint(clock.time)},0);
```

Why is that useful? Let's say I want to see what the elf's hands are doing at 15.65 seconds. I can have the code draw that frame, go back a few frames and then move forward again. I don't have to watch the first 15 seconds of the video every time I make a change. Multiply that by the number of changes I made and it saved a lot of time.

With the elf, the code had to keep one boot planted as the other one moved forward. The fix for the arms involved using the position and angle of the present to determine where both mittens should be. I didn't have to figure out the math for either of those. I did have to point out that the poor guy looked like he was walking backwards.

## What Do You Do With 40 Seconds?

Once the elf got all of the presents stacked, there were approximately 40 seconds before the next main part of the story. That's a long time to watch it snow. Here's part of the prompt I used:

> What if a reindeer (rudolph) ran in from behind the presents, happily jumped around, looked at the presents, and then ran back into the forest. Something to break up the 40 seconds more so it's entertaining.

I ended up supplying a picture of a reindeer to help with the facial features and changed my mind about where he'd come from. If it's Rudolph, why not have him fly in? Here's a closer look at that part of version 7. Watch the presents when he bumps them.

<video controls playsinline preload="none" width="100%" poster="/images/blog/creating-a-christmas-projection-with-github-copilot/07-reindeer.jpg" aria-label="Version 7: Rudolph flies in, jumps in the snow and nudges the presents">
  <source src="/images/blog/creating-a-christmas-projection-with-github-copilot/07-reindeer.mp4" type="video/mp4">
</video>

_[Watch Rudolph in version 7 (0:37–1:03)](/images/blog/creating-a-christmas-projection-with-github-copilot/07-reindeer.mp4)_

The presents looked like they were hanging from a string. They'd move together and the top one would jump again even though nothing had hit it. In the final version, the bottom two stay put and the top one tips on a corner, slides a little and settles back down.

## The One-Eyed Banana

My wife thought it would be fun to have the moon smile as a star went by. She wanted the eye to blink, the smile to stay around until the end and a Santa hat to drop onto the moon. Here's where I ended up:

<video controls playsinline preload="none" width="396" style="max-width:100%;height:auto" poster="/images/blog/creating-a-christmas-projection-with-github-copilot/12-moon.jpg" aria-label="Close-up of the smiling crescent moon with one blinking eye and a Santa hat">
  <source src="/images/blog/creating-a-christmas-projection-with-github-copilot/12-moon.mp4" type="video/mp4">
</video>

_[Watch the moon in version 12 (1:14–1:22)](/images/blog/creating-a-christmas-projection-with-github-copilot/12-moon.mp4)_

My highly technical prompt at this point was:

> could we integrate a 2nd eye somehow? It kind of looks like a one-eyed banana.

Copilot app made the crescent a little fuller as the star passed by so there was room for both eyes. Problem solved. 🙂

## The Final Video

Remember that little strip of stucco above the window? I wanted Santa and his reindeer to fly from right to left across it. As they approach the arch, they appear to fly farther away and then come back toward you on the left. That allowed them to fit in the space between the window trim and the Christmas lights.

Here's the two-minute video. If you want to skip ahead, check out Rudolph at **0:38**, the moon at **1:14** and Santa at **1:43**.

<video controls playsinline preload="none" width="100%" poster="/images/blog/creating-a-christmas-projection-with-github-copilot/Not-a-Sound.jpg" aria-label="Not a Sound: the complete two-minute Christmas projection simulation on the house">
  <source src="/images/blog/creating-a-christmas-projection-with-github-copilot/Not-a-Sound.mp4" type="video/mp4">
</video>

_[Watch the full video: Not a Sound (2 minutes)](/images/blog/creating-a-christmas-projection-with-github-copilot/Not-a-Sound.mp4)_

By the time I was done I had 14 different versions of the animation. So, of course, I had one more request to improve the preview page:

> Is there a way to have a single player that can play all versions (and allow them to be selected from a dropdown)?

I can now pause the animation, zoom in on the walls and switch versions without losing my place. The player also lets me add a comment at a specific point in time and saves it to a local file for that version. If you've ever tried to describe an animation issue in an email or a chat, you'll appreciate how handy that is.

## Creating Your Own Projection

If you'd like to try this out, start with a picture of your house at night with the lights on. If possible, take it from where you plan to put the projector as well as from the street to capture the different angles. Pick one small area and one thing you'd like to see happen. You can always add flying reindeer later.

Here's a prompt I'd use if I were starting over. Change the items in brackets to fit your scenario:

> Use the attached photo to simulate a projection on [the two walls on either side of my window]. Keep the camera fixed. Show me the areas you plan to animate as a transparent overlay first. Leave [the window, trim, roof and lights] untouched. Show me three stills of [an elf delivering presents] on the actual photo. Ask me about anything that isn't clear before you animate it.

Once you're happy with the stills, try this:

> Create a 15-second loop using JavaScript and HTML Canvas. Have [the elf walk behind the window, peek out on the other side and toss a gift]. Give me a local web page where I can pause, zoom in, move to a specific time and save comments. Use the same drawing code for the preview and the video. Keep the original version so I can compare the two. Once I approve the preview, render it to an MP4 using HyperFrames.

Those last two prompts are suggestions. You don't have to use the same tools I did. I used Node.js, Python, Chrome and FFmpeg locally. If you're starting with an empty folder, here's one more prompt to save you some time:

> Check which tools are installed. Create the dependency files and setup instructions for my machine. Add npm scripts named `build`, `check` and `render`, plus a local `server.py` for the review page. Have `check` compare the original photo with the animation outside the allowed areas before video compression. Check the first and last frames together as well. Show me how to run each step.

For example, here are the commands I can run once the dependencies are installed in my project. The npm scripts are specific to the project. They aren't built into npm.

```sh
npm run build       # Generate the artwork, masks and standalone player
python3 server.py   # Start the local review site
```

After reviewing the animation, I can stop the server with Ctrl+C and run:

```sh
npm run check       # Check the loop, window mask and key movements
npm run render      # Create the MP4
```

I also had Copilot app add the things we learned to `.github/copilot-instructions.md`. If I decide to do a Halloween animation, for example, I don't want to start over explaining where the window is or how the review process works.

**What about projecting it onto the actual house?** That's a separate step. I'd need a version with only the animation on a black background, a test grid to line it up from the projector's actual location and a way to adjust the mask. That's the next thing I'm working on. In my case, the lower roof could block part of the wall. If I can't see that part of the wall from the projector lens, changing the code isn't going to fix it.

If you give this a try, here's one thing I'd recommend. Before you spend a lot of time getting the characters to look just right, have one of them walk behind a window and come out on the other side. It's a quick way to find out if the timing and placement work. And if the character is carrying something, make sure you figure out how they're going to get back to pick up the next one!
