# The turtle flies to the pie

**Why:** a surprise for people who linger in the room, and a nudge towards the cookbook.

**What happens** (about 12 s, about 20 s after entering the room, then every 3 to 5 minutes):
1. A scent wisp leaves the pie, shaped like a beckoning hand, and reaches his nose. His eyes go wide; he turns.
2. He strains and shakes, and two absurdly small wings pop out.
3. He floats along the scent, eyes shut, legs paddling. Halfway he sags, panics and flaps back up.
4. He hovers over the pie, sniffs, leans in for a bite, and yelps: too hot.
5. The wings burst into feathers. He hangs, drops, bounces off the bed, lands on his shell on the rug, rocks and
   flips upright as if nothing happened.

**Rules**
- Works for Gurtle and Jurtle. A tap still swaps the look. In the air he is scenery, not a button.
- The pie stays whole and clickable throughout.
- Never starts while he is hovered, focused or swapping, while the cat is being fed, during the tour, while zooming
  to the desk, or in a hidden tab. It waits and tries again.
- Flap, pop and bonk tones follow the SFX settings. Cues missed in a throttled tab are dropped, not played late.
- Reduced motion: no flight, no scent, only a still sniff towards the window.
- Stores and sends nothing.

**Approaches**
- *One timed pose function, like the cat's feeding outing* (chosen): testable, and one clock drives everything.
- *Framer Motion keyframes*: less code, but sounds, feathers and sprite swaps would each need their own timers.
- *One big pre-drawn animation*: heavy files, times two looks and four lighting grades.

**Builder's calls:** the trigger was the owner's pick ("on his own"). `?fly` starts it after 2 s, like the room's other
test params. The bounce off the bed is there because the bed is directly under the pie.
