---
title: "Orchestrating My Govee Christmas Lights Using the GitHub Copilot App"
date: 2026-12-25T10:00:00-07:00
categories:
  - "github-copilot"
  - "ai"
tags:
  - "github-copilot"
  - "copilot-app"
  - "govee"
  - "python"
  - "smart-home"
  - "home-automation"
coverImage: "cover.jpg"
draft: false
typora-root-url: ../../../../public
---

"15 red strands and part of another strand."

That's an actual message I sent to GitHub Copilot app a few days before Christmas. I was looking at my Govee icicle lights, counting strands and typing what I saw, because one of us could send commands to the lights and the other one had eyes. I was doing this during the day so a camera didn't work well, although you'll see that a camera did come into play later in the process.

I have a lot of [Govee](https://us.govee.com) lights running for Christmas: nets, icicles and permanent lights along the roof line. I'm a big fan of their products since they "just work" and can all use the same app. The nets are the stars of the show though since they can draw pictures and animate them. A ghost in a Santa hat chases Pac-Man (who is also wearing a Santa hat), the Grinch steals a bulb, stockings show up, Christmas trees, candy canes, and so on. The problem was that everything around them did its own thing. The net lights would switch to red and white candy canes while the icicles next to it were happily glowing some other color.

I wanted the lights to act like one show. The Govee app lets you do a lot, but it didn't have all of the features I wanted. When the net changes, everything else should change to match but I want to control the colors, timing, how strands light up, and more. (If you read my post about [creating a Christmas projection](/creating-a-christmas-projection-with-github-copilot/), you already know that I don't do simple decorations 😀)

Here's where it ended up. Watch the icicles around the edges as the net lights change. My phone brightened things up so the video doesn't really do it justice, but you'll get the overall idea. The video starts with the ramada lights in the backyard and then shows some of the house lights.

<video controls playsinline preload="none" width="1600" height="900" style="width: 100%; height: auto;" poster="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-show-scene-changes.jpg" aria-label="A net light on a backyard ramada changes from candy canes to the Grinch as the icicles above it change from red and white to red, white and green. Then a net light on a balcony changes from Christmas trees to red stockings as the icicles and roof lights change to red, white and green">
  <source src="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-show-scene-changes.mp4" type="video/mp4">
</video>

_[Watch the scene changes (44 seconds)](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-show-scene-changes.mp4)_

Did you notice that the icicles changed a second or two before the net did? There's a reason for that, and I'll get to it in a minute.

This post walks through how it was built using [GitHub Copilot app](https://github.com/features/ai/github-app), from the first question to an app that runs all night on a small Linux box. I went back through the app's session history to write this, so the prompts are the real ones, typos and all. I've included the parts that didn't work too, because there were plenty of those.

> **Note:** This is a personal project and isn't affiliated with Govee. The code is available at [github.com/DanWahlin/govee-app](https://github.com/DanWahlin/govee-app) if you'd like to look around or try it with your own lights.

## Part 1: Can I even talk to these things?

### The first prompt

It started just after midnight on December 13th with a question. I didn't have a plan or a spec. I didn't even know if it was possible:

> I have a bunch of govee products running for Christmas. Icicle lights, 2 nets, permanent lights, etc. They're on my wifi network and I have a govee login. Is there a way to control them from here or is there an MCP server option?

Copilot told me it couldn't control the lights from the chat yet, but that Govee has an API and there was a community MCP server I could look at. Either way, I'd need an API key.

I got an API key but then life happened, and I came back to it on December 21st:

> OK - I've done this and have an API key. Can we try doing something?

One thing I'd recommend here: don't paste a key into a chat. I told Copilot where it would be instead:

> I will put the key in the root .env file as GOVEE_API_KEY

A few minutes later the light bulb in my office turned red, then green, then blue, and then went back to normal. That's not much of a Christmas show, but it proved that the whole path worked. A few minutes after that, the net lights outside were turning on and off.

### Who's in charge?

With basic control working, the idea got more specific. Let the net light play a scene, and have the icicles and permanent lights follow along with matching colors while giving me full control over the timing, colors, icicle and permanent light animations, and more. 

I had tried doing what I wanted in the Govee app with the DreamView and SceneStage features, but never found a way to do exactly what I wanted. Scenic DreamView comes close since it can put one scene on a group of different lights, but I wanted each light to have its own colors and effects for every scene in the playlist. For example, when the Christmas trees show on the net light, I want to show those specific colors on the icicle and permenant lights, animate them in different ways, and control how long everything displays. Then when the Grinch scene plays, the colors across the other lights should automatically change and animate.

My first thought was that I'd keep using the playlist in the Govee app for the net, and we'd react to whatever it was playing - an event-based approach. It didn't work. The net moved on to the next scene and the other lights just sat there.

The reason turned out to be important. The API can start a scene, but it apparently can't tell you which scene the Govee app's playlist is playing right now. There was nothing to react to.

So we flipped it around. Instead of following the Govee playlist, *our* app would own the playlist. If it's the one that starts each scene, it always knows what's playing. That one decision shaped everything that came after it:

- **Lead light:** Plays the picture scenes. For me that's a Govee net light.
- **Follower lights:** Get colors and effects that match the lead.
- **Group:** One lead, its followers and a playlist.

The first group was "Ramada" for the area in the backyard, with one net light, one set of icicles, one set of permanent lights and 8 scenes. About an hour and a half after the office bulb changed color, I had a local web page that could run it.

And that's also the answer to the question about the video. At a scene change, the app updates the followers first, and those commands go directly over my home network. Then it starts the scene on the net, and that request has to take a trip through Govee's cloud. The net ends up a little late to its own party.

### How do you match colors you can't see?

There was a catch. The followers had to match the scene, so I asked myself the obvious question: what colors are in the scene?

Govee's API gives you a scene's name and an ID. That's it. No colors.

Copilot was honest about how it handled that in the first version:

> I guessed the colors from each scene's name

"Candy Canes 2.0" is a pretty easy guess. "Christmas Grinch heart" is less so.

What followed was a tour of ideas that didn't quite work out. Copilot tried to read the scenes using the same sign-in that Govee's mobile app uses. That was rejected with a status code of 454, and we stopped so that my account didn't get locked. (Remember that number. It comes back.) Then we tried opening the Govee app through iPhone Mirroring on my Mac so Copilot could look at the scene editor. It was a fun idea, but it wasn't reliable enough to build on.

I'll come back to colors, because the final answer involved going outside with a camera.

## Part 2: I'm the eyes

### A simulator with icicles

Matching colors was a good start, but I didn't want the followers to only sit there with a fixed color. I wanted them to move. Before trying anything on the real lights I wanted to see it on the screen, and icicle lights have an unusual shape:

> the iclcles go 3, 5, 7, 5, 3 and then repeat. That's the number of LED lights per strand.

> So, it'd be nice to show those in what you create in a pattern across the screen.

Copilot built a small prototype page that drew the strands with the right lengths and animated them.

<img src="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/icicle-preview.webp" width="500" alt="The Lights panel in the app, with an animated preview of the icicle strands in red, white and green above a preview of the permanent lights" />

*This is how that preview looks in the app today. The icicles still use that 3, 5, 7, 5, 3 pattern.*

Once I could see it, I could be more specific about what I wanted:

> Now, how can we animate the lights. Something like:
> - Animate from top to bottom
> - Animate from bottom to top
> - Fade in Fade out
> - Mix the colors in the overall pallete per strand (and for the permenent lights - I think it does that.

At this point Copilot started to talk about LAN control versus cloud control, and I was lost. My highly technical response:

> why would I want LAN animation? I'm still confused?

It's a good example of why it's worth stopping to ask. It turns out there are two ways to talk to these lights, and they're good at different things:

![Flow diagram: the browser talks to the Python app, which uses the Govee Cloud API for scenes and power on the lead light, and the home network over UDP for animation on the follower lights](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-control-flow.webp)

The cloud API is what starts scenes and turns lights on and off, but it has a daily limit on the number of calls. You don't want to spend one on every frame of an animation. The local network option goes straight to the light, so it's faster and there's no limit to use up. You turn on "LAN Control" for a light in the Govee app and it starts listening.

Once I understood that, my answer changed:

> Ah - OK. Let's add LAN animation but actually hook this up to the real lights so I can see it in action.

### "Yes! That worked."

The first LAN tests sent red, green, blue and white to the followers, and I reported back:

> Yes! That worked. Do it one more time please.

It wasn't all smooth. The animation would look great on the web page and the real lights would do something else, or nothing at all:

> I selected top to bottom and see the effect in the page. But, not on the real lights?

> I'm confused, we successfully tested top to bottom earlier. That won't work now?

That gap between "the code ran" and "the lights did it" was the theme of the whole project. Copilot could check that a command was sent. It couldn't check that anything lit up (camera wasn't an option during the day). That was my job.

### The great icicle experiment

The icicles were the hard part. I wanted different colors on different strands, and I knew the hardware could do it because Govee's own app does it:

> Let's experiment more with icicles. If govee can change each individual light then we can too.

What followed was about two hours of Copilot sending a test pattern and me describing what showed up. Here's a sample of my side of the conversation:

> Yes - blue!

> You changed it too fast. Show again.

> I need time to count since some of the colors span strands.

> 26 blue strands. 3 red but the 1st of those (next to the blue) has 2 blue strands. 51 strands are dark (11 before the halfway point + 40 after it).

My neighbors may have wondered why I was standing outside pointing at my lights and counting.

All of that counting paid off. There are 80 strands in that set of icicles. Two of the formats Copilot tried could only reach about the first 30 strands. That's why so many of them were dark. A third type of command split the lights into blocks, and that one reached every strand: 10 blocks with 8 strands in each.

Then it stopped working. The commands were right, but the lights were missing some of them. Copilot checked the connection and the icicles were taking anywhere from 100 to 800 milliseconds to respond, when they responded at all. So I moved:

> I'm outside with my laptop next to the router the icicle lights should be hooked into.

The fix was to slow down. Instead of sending everything as fast as possible, the app now waits 0.3 seconds between block commands. After that change:

> Oh - now I'm seeing red moving across

A single band of color moving across a set of icicles never looked so good. We never did find the format that Govee uses to control every individual LED. That said, 10 blocks turned out to be plenty for what I wanted.

Here's what one of those commands looks like in the final code. The `mask` says which blocks to change and `rgb` is the color:

```python
def _block_packet(rgb, mask):
    """One ptReal command that sets every block (segment) in the bit mask to one color."""
    data = bytes([0x33, 0x05, 0x15, 0x01, *rgb, 0, 0, 0, 0, 0]) + mask.to_bytes(BLOCK_MASK_BYTES, "little")
    data += bytes([reduce(lambda a, b: a ^ b, data, 0)])
    # Some lights apply only the first command in a message, so send one per message.
    return _message("ptReal", {"command": [base64.b64encode(data).decode()]})
```

I would not have worked that out on my own in an afternoon. Copilot wouldn't have either without someone telling it that 51 strands were dark.

My favorite effect ended up being the simplest one. "Mix palette" gives each block a color from the scene and then shifts all of them over by one every few seconds. This is the line that does it:

```python
return [palette[(i + step) % len(palette)] for i in range(count)]
```

## Part 3: Pointing a camera at the problem

### What if it could see?

The followers could move, but the colors were still based on guesses. I was fixing them by hand when this occurred to me:

> I just realized that if we could embed a webcam feature into the app, you could play the animation/effect, read the camera to get the colors, and then update them. Could we do that! Would make it much easier to match all the colors up.

Followed shortly by:

> I'd like to run through each animation as a group (the whole playlist), grab video, have the app update the colors for the animation, then move to the next one and do the same thing. Basically a bulk operation so speed things up.

Copilot added both. You pick a camera, aim it at the lead light, and the app plays each scene, records a clip and suggests colors.

The first run did not go well:

> OK - that didn't work. The colors are way off. Can you show me the video that was captured? I tried to press "Save selected" but it didn't seem to take. 

There was no video to show me. The app deleted each clip after it was analyzed, so the whole run was gone. My suggestion was to go one at a time:

> Maybe it should do 1 at a time, clean up, then move to the next one. Still a bulk operation but not one huge video?

Now each clip is recorded, saved and analyzed before the next one starts. Saving the clips turned out to be the more important half of that change. When the color code got better later, I could run it again on the videos I already had. As I put it at the time, "I don't want to go outside and recapture them - it's cold!"

Here are four of the scenes it had to deal with:

<video controls playsinline preload="none" width="1600" height="900" style="width: 100%; height: auto;" poster="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/net-light-scenes.jpg" aria-label="Four net light scenes: Pac-Man and a ghost, the Grinch stealing a bulb, Christmas stockings and candy canes">
  <source src="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/net-light-scenes.mp4" type="video/mp4">
</video>

_[Watch the net light scenes (11 seconds)](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/net-light-scenes.mp4)_

### Christmas brown

The colors were still wrong. Here's the review screen for the Christmas stockings, which are red and white. The app decided on brown, a dusty pink and tan:

![The capture review screen, showing red, white and green as the current colors and brown, pink and tan dots as the detected colors for the Christmas stockings scene](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/capture-review.webp)

*The detected colors are the dots on the right side of the arrow. Nobody has ever asked for tan Christmas lights.*

I didn't know if that could be fixed, so I asked for a manual way out:

> Would be nice is to have a color picker option for overriding what the app chooses for colors. Something where people could click on the video with a color picker (click the icon for that, move over the video, select a color, do it again and again as long as they want - they'd have to pause the video of course), pick all colors they want, and then save that. Do you think that'd be a better approach?

That's one of the most useful features in the app. Pause the video, click a light, and you have your color. When automation is only right some of the time, give people an easy way to correct it.

![The color picker open on a paused video of the net lights, showing the hex value of a blue light and three picked colors below the video](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/color-picker.webp)

*Picking colors from a paused video. The app shows the color under the pointer, and each click adds it to the list.*

A day later I asked for a full review of how the app chooses colors, and Copilot found the real problem. The net hangs in front of a stone wall. The first version averaged everything in the picture that was bright, and most of that was the *glow on the wall*. The stone gave us brown.

You'd think the fix would be to look at the LEDs instead, but the center of each LED is so bright that the camera records it as white. The color you want is in the thin ring of glow around it. So that's what the new version reads. It finds the bright centers, looks at the pixels right next to them and ignores the wall:

![Frames from the recorded clips next to the same frames with everything but the LEDs removed, for candy canes, Pac-Man and stockings](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/led-mask.webp)

*Each recorded frame next to what the app looks at. The wall is gone and only the lights are left. A few reflections still get through.*

What if there's no colored glow around a bright center? Then it's a white LED. After the change, the stockings came back as `#FF021E` and `#FFFFFF`. Red and white. Problem solved. 

It isn't perfect. Red right next to white can still look a little pink to a camera, which is why the color picker is staying.

## Part 4: From experiment to app

### A place to live

All of that happened in one long chat on December 21st. Around 8:15 PM I added the folder as a project in the Copilot app, and the first commit went in at 8:36 PM. That's about nine hours after the office bulb turned red.

Here's what it looked like that day:

![The first dark dashboard, with a list of scenes and several dropdowns for preview effects and follower lights](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/first-dashboard.webp)

*The first version. It worked, but even I was confused by some of the options.*

A lot of my prompts from this period are me pointing at my own app and asking what something does. "What is "mix palette"?" is a real one. So is this:

> Can we add a description below each dropdown that explains our custom options?

If I didn't understand it, nobody else in my house was going to.

### Ask for the review

Once the features worked, I asked Copilot to step back:

> do a full UI/UX review. What can we do to make it look cleaner and more professional?

It gave the app a B (which was being way too nice) and said it "feels more like a developer dashboard than a finished lighting app." My reply:

> Do all of these. Make it an amazing app that's easy to use on desktop or on phone.

That's when it got drag-and-drop ordering for the playlist, a proper scene editor and a layout that worked on a phone. I did the same thing with the code:

> Do a full code review and see if there's any code that can be reused, that dead code is removed, the code follows best practices, is modular, and could pass a rigorous code review.

Another B - asking for grades is still hit or miss with LLMs. This one was worth the time though. It found that the app identified playlist items by their scene, so the same scene couldn't be used twice safely. It also found that if I had the page open on my phone and my Mac, one could quietly overwrite changes made on the other. I would've run into that eventually and had no idea what happened.

Asking for a review as a separate step works well for me. "Build this" and "find what's wrong with this" get you very different results.

### Prototypes first, please

The next version looked better:

![The second dashboard, a dark layout with a now playing area, a playlist and a lights panel](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/second-dashboard.webp)

But it still felt plain to me. This time I asked for pictures before any code:

> Do another analysis of the UI. I feel like while it's been cleaned up, it's still lacking quite a bit and not as professional as I'd like - very plain. Can you give me a few prototype screenshots of how you think we might make it better?

The first idea used frames from my videos as the artwork:

![A rejected prototype that uses photos of the net lights as large backgrounds and playlist thumbnails](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/photo-prototype.webp)

I wasn't a fan, and I also hadn't explained what I was after very well:

> I don't want the pictures integrated like that - they're not high quality enough. I'm talking more about a general UI revamp that adds a splash of color, or gradients, or something to make it looks like a top notch super professional app.

Then I gave it some room:

> You're free to evaluate the structure too. If there are places tabs make sense then consider that. Don't force anything, but use your vast knowledge of UI to determine what might make it look super great and "wow".

That got me three very different directions, which Copilot named Glow, Dusk and Bright:

![Three prototypes side by side: Glow with a black background and colorful scene tiles, Dusk with a purple and orange gradient, and Bright with a white layout and blue header](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/three-looks.webp)

I picked Bright and asked for a dark mode to go with it. Here's the result:

![The final Light Shows app in light mode, with a blue now playing area, a Christmas playlist and animated previews of the icicle and permanent lights](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-shows-app.webp)

![The final Light Shows app in dark mode](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-shows-app-dark.webp)

*The final app in light and dark mode. These screenshots use simulated lights so that taking them didn't interrupt the show outside.*

Throwing away a screenshot is a lot cheaper than throwing away a finished UI. I'd do it this way again.

### What's not in it

This is probably my favorite part. More than 8,000 lines of code, and there's no frontend framework, no npm install, no build step, no Docker and no database. It's Python, HTML, CSS and JavaScript modules. Playlists are saved in a JSON file.

Late in the project I'd lost track of how the pieces fit together, so I asked:

> Right now we have to run the website locally. But, I thought we had a Python process on the machine that communicates with the lights that was separate. Let me know the architecture there.

It's one Python process. It serves the web page, but it also runs the shows, with one background thread for each group of lights. The browser is only a remote control. You can close it, restart your phone or walk away, and the lights keep going. Copilot explained the option of splitting it in two, but it would've added work without giving me anything I needed, so I left it alone.

One detail I liked: the page asks the server for an update every second and a half. At first, the server sent everything each time, about 41 KB on my real playlist. Now the page says which version it already has and usually gets back about 1 KB. That's a 97.6% drop, and it's the type of thing I would've ignored until my phone felt slow.

## Part 5: Moving to a little Linux box

### What's on that machine again?

My Mac was running the show, which meant my Mac had to stay on. I had a 2016 [Intel NUC](https://en.wikipedia.org/wiki/Next_Unit_of_Computing) sitting around that would be a much better home for it:

> I have a linux box (NUC device) on the network. Can you see it? Ultimately I'd like to get this running there.

Copilot couldn't connect to it. We looked into SSH for a bit, and then I remembered something:

> OK - I guess I converted that box to a Windows machine. What would I need to do for you to access it on Windows?

So much for my Linux box. I tried to install the SSH server on Windows, and the install got stuck. I'm patient, but not that patient. I wiped it and installed [Omarchy](https://omarchy.org) Linux instead.

From there it moved quickly. The app runs as a systemd service that starts on its own, even if nobody is logged in. Copilot recommended that over Docker because the app finds lights by sending a multicast message on the local network, and containers make that harder. Copilot gave me the firewall commands to run, and I pasted back the list of rules when I was done. Good thing, because it noticed that one of them was set to TCP and the lights answer over UDP. That would've been a fun one to track down later, since the web page was already working fine.

### A prompt that writes the next prompt

By now the chat history was long, and I wanted to start fresh in the project itself. So I asked for this:

> I'm going to open the project directly now (our lights project). Give me a seeder prompt to give it that summarizes our work.

What I got back was a "Project Primer" with the goal, the current state, the architecture, the key files and the features that were already done. The part I found most useful was the list of things we decided *not* to do. Here's a piece of it:

> Use native Python, HTML, CSS, and JavaScript ES modules.
>
> There is intentionally:
> - No React or other frontend framework
> - No npm dependencies
> - No frontend build process
> - No Docker
> - No external database

That word "intentionally" does a lot of work. Without it, a new session could look at the project and helpfully suggest React. I pasted the primer in as the first message of the next session, and it picked up right where the last one stopped. If you have a long chat that you're afraid to leave, try this.

## Part 6: Things that only break at night

### The lights that wouldn't turn off

My lights have an on and off schedule in the Govee app, and our app is supposed to respect it. One morning, it hadn't:

> I changed the lights to turn off at 2 am but they were still on this morning. Did our app have the original time (sunrise) and keep them on as a result or is this a govee issue?

I was hoping it was Govee. It wasn't.

Copilot went through the logs from that night. Our app doesn't store an off time at all. It checks the lead light every so often and pauses the show when the light is off. Govee turned the lights off at 2 AM, right on time. Then, before the next check, our app moved on to the next scene in the playlist. When you send a scene to a Govee light that's off, it turns on.

So the lights were off for a moment, and then we turned them back on for the rest of the night. 

The fix is a single question before each automatic scene change: is the lead light still on? If not, don't send anything. What I liked is that Copilot reproduced the bug with simulated lights first, added a test for it, and then fixed it. I didn't have to stay up until 2 AM to find out if it worked.

### "I think the app is hard-coded"

Everything so far was built around the backyard. When I added a second "group" into the app for the front of the house, with two sets of icicles and more permanent lights, Mix palette fell apart:

> When I tried to use Mixed palette on the Front lights which has 2 icicle lights and permanent lights, it didn't work right at all. So, I think the app is hard-code (or limited) to the Ramada lights. Is there no way to actually detect lights on a strand dynamically using Govee APIs or other 3rd party software?

It was hard-coded. The app knew how to split up exactly one model of icicles: the ones I'd been standing next to and counting. All that work in Part 2 had been turned into a rule that only applied to my backyard.

Adding the new models to the list fixed it for me, but not for anyone else. And one thing bothered me:

> But, my question is how is the govee app able to figure this out automatically? If the app can do it then we should be able to do it because I never have to do a test with the app. Everything just works.

Copilot's first answer was that the public API doesn't say how many lights are on a strand, which is true. I didn't think that was the end of it:

> Please research work others may have done in this area. I suspect it's possible to make this dynamic.

That did it. The Govee app gets those details from my Govee account, and other developers had already written about how. Remember the 454 status from the first day? It wasn't a rejection. It was Govee asking for a code that it sends by email. The app now has an optional sign-in that handles the code and reads the real numbers for each light.

![The Light details window, listing two icicle lights with 10 segments each and the front permanent lights with 14 segments](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-details.webp)

*The lights on the front of the house. "Automatic value" means the number came from Govee and I didn't have to count anything.*

Since this one involves an account password, I had a question before I typed anything:

> Where is the password stored? I want to make sure it would never be accidentally put somewhere that could be checked into git.

It's stored outside of the repo, only my user account can read the file, and there's a test to make sure it stays that way. It is plain text on that machine, though, and the README says so.

The lesson for me: "the API doesn't support that" and "that isn't possible" are two different answers. If you've seen something work, push on it.

### Making it work somewhere else

I asked if the app would run on Mac, Windows and Linux. The answer for Windows was "mostly." The search for lights didn't work well there without a firewall rule, and Windows could go to sleep during a show. Copilot fixed both and added GitHub Actions to run the tests on all three operating systems.

Except the macOS check never ran. GitHub didn't have a free macOS machine for it, and the job was cancelled twice. After the second time, I pointed out the obvious:

> We have a Mac right here - why not use it?

So now Linux and Windows are tested on GitHub, and my Mac handles macOS before each push. Sometimes the answer is sitting on your desk.

I also added HTTPS. Browsers only let a web page use the camera on a secure address, so recording from my phone would never work over plain HTTP. [Tailscale](https://tailscale.com) can give the app a private HTTPS address that only my devices can reach. I still need to try a full recording from my iPhone that way, so I'm not declaring victory on that one yet.

## Part 7: The fun stuff

### Don't make me do it twice

Some of the best features came from using the app and getting annoyed. Adding scenes to the front of the house was one of those times:

> I used the app to create a new group. As I was adding items to the playlist that also existed in the Ramada playlist, I had to redo the colors. If an existing animation is already in an existing playlist there should be an option to copy the existing colors as well since the user may have already done that work earlier.

Now when you add a scene that's been used somewhere else, the app shows you those colors with a "Use these colors" button:

![The scene editor with two colors, buttons to add a color, use a photo or copy colors, and a row of colors from another group with a Use these colors button](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/scene-editor.webp)

No review would've found that. You have to be the person doing it for the second time.

### What else should it do?

With the bugs out of the way, I asked an open question:

> Anything left to do? Ideas on other things we should consider for features?

Copilot came back with a list and I picked from it:

- **Season playlists:** Christmas, Halloween and July 4th can each have their own playlist that starts on a date you choose.
- **All groups control:** Start, pause or turn off the backyard and the front of the house with one button.
- **iPhone app icon:** Add it to the Home Screen and it opens in full screen.
- **Shuffle:** Every scene plays once in random order, and then it shuffles again.

![The Edit Christmas dialog, set to use the playlist from November 28 to January 6 each year](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/season-playlist.webp)

I said yes to automatic backups too, but I didn't love the first version:

> OK - I'll only use this during holiday seasons. So, can it only create backups when something actually changes? No need for daily backups.

There's no reason to back up the same Christmas playlist every day in the middle of July. It now makes a backup only after something changes, and keeps the 30 newest ones.

And here it is on a phone:

![The Light Shows app on an iPhone screen in light and dark mode](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/light-shows-iphone.webp)

## The Final Show

Here's the front of the house for a single item in the playlist. After a minute it changes to another one and all of the lights sync up - it looks pretty cool in person.

<video controls playsinline preload="none" width="1600" height="900" style="width: 100%; height: auto;" poster="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/front-of-house.jpg" aria-label="The front of the house at night, with net lights, icicles and lights along the roof line">
  <source src="/images/blog/orchestrating-my-christmas-lights-with-github-copilot/front-of-house.mp4" type="video/mp4">
</video>

_[Watch the front of the house (11 seconds)](/images/blog/orchestrating-my-christmas-lights-with-github-copilot/front-of-house.mp4)_

From the office bulb to the last commit was about three days, with 24 commits and 109 automated tests. Copilot wrote the code. So what did I do?

Looking back through the history, very few of my prompts were about code. I told it what I saw on the lights. I said when something was confusing. I decided what mattered and what to skip. And I pushed back a few times when I thought there was a better answer. Here's what I'd take from that:

- **Prove the path with the smallest thing you can.** One bulb changing color told me more than a plan would have.
- **Be the eyes.** Anything that touches the real world needs someone to say what happened. "It didn't work" is OK. "26 blue strands, 3 red and 51 dark" is much better. Point your agent at a camera when possible.
- **Keep the raw data.** Saved videos let me improve the colors later without going back outside.
- **Say when you're confused.** I typed "I'm confused" a lot. It either got me a better explanation or exposed something that needed to change.
- **Ask for reviews and prototypes as their own step.** They found things that I didn't know to ask about.
- **Question the first "no."** Someone else may have already figured it out.

## Creating Your Own Light Show

If you have Govee lights, you can start with [the app](https://github.com/DanWahlin/govee-app). The README covers the API key, LAN Control and setup.

If you have a different brand, or you'd like to build your own, here's a prompt I'd use if I were starting over. Change the items in brackets to fit your scenario:

> I have [two net lights, icicle lights and permanent lights from Govee] on my home network. Research the official API, local network options and what other developers have learned about them. Tell me what each option can and can't do. Then write the smallest script that changes the color of [the bulb in my office] and puts it back. I'll put the API key in a .env file. Don't display it or commit it.

Once that works, move on to the harder lights and make yourself part of the test:

> I want [the icicles] to show different colors in different sections. Send one test pattern at a time and hold it for 30 seconds. Tell me what I should see, then wait for me to tell you what I actually see. Keep a list of what worked and what didn't.

And before you build a user interface around it:

> Create a simulator that draws my lights on a web page using the same animation code that controls the real ones. Show me three different designs as screenshots before you change the app.

Those last three prompts are suggestions based on what I learned. My real ones were a lot messier, and it still worked out.

If you give this a try, here's one last piece of advice. Before you build anything fancy, find out how many lights are on each strand. You can look it up, ask an API or have your AI agent research it. Or you can stand outside in December and count them. I've done it, and the answer is 80!
