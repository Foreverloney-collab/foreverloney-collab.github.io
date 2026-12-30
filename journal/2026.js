// The journal of 2026: the entries and the patch notes. The newest comes first.
//
// Entries. To add one, copy a block and change it.
//   from:          only for an entry about several days: the first day. Then "date"
//                  is the last day.
//   project:       the id of the project in content.js, or empty
//   learned, hard: only the own words of the owner of this website. While they
//                  are empty, the page leaves them out.
//                  \n\n in the text starts a new paragraph.
//   own:           only for an entry that is just the owner's own words, without the
//                  parts such as "What I built". Those stay empty then.
//   pics:          pictures from the img folder, each with a short text.
//                  Two pictures become a before and after picture with a slider.
//
// Patch notes. One line for each fix, for people who do not code: what the
// player noticed, and how it is now.

addYear({
entries: [
{
  date:"2026-12-31", title:"The city I'm picturing", project:"city",
  own:"I want a city where every house has its own personality. The construction worker shouldn't just sit at a computer. I picture tool bags, heavy boots in the corner and weights, so when he's working, you see him pumping iron. It's not there yet, but now I can describe what I want and start building it.",
  built:"", wrong:"", fixed:"", learned:"", hard:"",
  pics:[],
},
{
  from:"2026-12-25", date:"2026-12-30", title:"My first days", project:"",
  built:"A to-do app, two snake games, a 3D city for my agents, and this website. All of it with AI.",
  wrong:"",
  fixed:"",
  learned:"I used to use AI for basic things, like homework questions and keeping track of my Magic cards. I'd type one short sentence and get a whole list back, but it never felt original.\n\nNow I'm learning to work with AI as a partner and a tool. If I just ask for an umbrella with embroidery, I'll get a random color and a random pattern. So I ask for a black umbrella with snake embroidery, in the size I want, with the pattern repeating every 4 inches. My messages don't have to be long. They just have to be clear enough that the AI isn't making every decision for me.",
  hard:"At first, I jumped in with no idea what I was doing. The hardest part has been deciding what my AI agents really need. One source tells me an extension isn't necessary, and another says it's required. In the end, I have to work out who to trust and make the call myself.",
  pics:[],
},
{
  date:"2026-12-29", title:"The snake game fits in a pocket", project:"snake-3d",
  built:"The game now works on phones. You swipe to steer and tap to start. It has a pause button, a 3-2-1 countdown, and a layout for both ways of holding the phone. On a slow phone, it lowers its graphics by itself.",
  wrong:"A review found that the pause button would not react while another finger was on the screen. It also found a mistake that could have stopped the game on a phone that gets slower.",
  fixed:"The game now follows every finger on its own, and both cases have a test. The game has 196 tests in its test file. A real phone has not been tested yet.",
  learned:"", hard:"",
  pics:[["phone.jpg","The game in the size of a phone"]],
},
{
  date:"2026-12-29", title:"The shadow that was not a shadow", project:"snake-3d",
  built:"A smoother game, also with a long snake, and a hidden display that writes down every freeze.",
  wrong:"The shadow of the golden snake flickered and had an odd shape. It was not the shadow at all. It was the yellow light around the snake. In bends it lay over itself, got too bright and hid the real shadow.",
  fixed:"The light is now one soft shape that follows the body. In 50 test rounds in the Brave browser, 48 had no freeze. Two did, and the cause is still not known.",
  learned:"", hard:"",
  pics:[["light-before.jpg","Before: harsh yellow rays in the bends"],["light-after.jpg","After: a soft light, and the shadow shows"]],
},
{
  date:"2026-12-28", title:"Golden apples, portals and spreading lava", project:"snake-3d",
  built:"Cherries, a golden apple that makes the snake faster for 5 seconds, two portals in the space level, and lava that spreads in the volcano level.",
  wrong:"When the snake got faster, the game skipped up to 1 in 10 images for a second.",
  fixed:"The graphics card now draws the whole effect in one go. There is also a speed limit, so the boost never gets too fast.",
  learned:"", hard:"",
  pics:[["lava-before.jpg","Before: four pools of lava"],["lava-after.jpg","After: the lava spreads"]],
},
{
  date:"2026-12-28", title:"A game that feels like a game", project:"snake-3d",
  built:"A start screen, a pause, sounds, a bigger board, quicker steering, and a snake that blinks and puts out its tongue.",
  wrong:"The game froze for a moment at the first piece of food. Starting the sound can stop the page for up to half a second.",
  fixed:"The sound now starts when the page opens, before anyone plays.",
  learned:"", hard:"",
  pics:[["garden-now.jpg","The garden level"]],
},
{
  date:"2026-12-28", title:"From seven agents to one builder", project:"",
  built:"A simpler way of working: one AI that builds, and one that reviews.",
  wrong:"The day before, tasks took too long with the full team. A big feature took about 30 to 75 minutes.",
  fixed:"I took out the worker, the tester and both deciders. Big changes now start with a plan that I approve.",
  learned:"", hard:"",
  pics:[],
},
{
  date:"2026-12-28", title:"An office becomes a city", project:"city",
  built:"A 3D office with my seven agents at their desks. A few hours later it was a small city, where six agents have a home with a roof that lifts off, and the manager has a tower.",
  wrong:"It only plays a demo, and does not show what the agents really do. The list of known problems has 13 points, such as legs that go through a chair.",
  fixed:"Not yet. The points are written down for later.",
  learned:"", hard:"",
  pics:[["office.jpg","The office, 27 December"],["home.jpg","One home in the city, 28 December"]],
},
{
  date:"2026-12-27", title:"Faster, but not smoother", project:"snake-3d",
  built:"Two speed-ups in every level, each with its own effect on the screen.",
  wrong:"The game dropped images at every speed-up. Each streak in the effect was a separate part of the page, and that was too much work for the browser.",
  fixed:"All streaks are drawn on one canvas. Finding and fixing it took about an hour.",
  learned:"", hard:"",
  pics:[],
},
{
  date:"2026-12-27", title:"Five worlds for one snake", project:"snake-3d",
  built:"Five levels with obstacles: garden, desert, ice, volcano and space. About an hour later, each one got its own landscape.",
  wrong:"My notes have no big problem for this step.",
  fixed:"",
  learned:"", hard:"",
  pics:[["space-before.jpg","Before: only a colour and some rocks"],["space-after.jpg","After: its own landscape"]],
},
{
  date:"2026-12-27", title:"The snake goes 3D", project:"snake-3d",
  built:"The same game again, now in real 3D, with a snake that glides over the board.",
  wrong:"The review found a weak test. It would have passed even with a black or missing floor.",
  fixed:"The test got stricter. It now looks at the colours that are really on the screen.",
  learned:"", hard:"",
  pics:[["snake-3d-first.jpg","The first 3D version"]],
},
{
  date:"2026-12-27", title:"My first game", project:"snake",
  built:"A flat snake game in a dark, retro look. Then shading made it look round, but it was still flat.",
  wrong:"My notes have no big problem for this step.",
  fixed:"",
  learned:"", hard:"",
  pics:[["snake-flat.jpg","Before: plain squares"],["snake-shaded.jpg","After: shading and a round body"]],
},
{
  date:"2026-12-27", title:"One place for many projects", project:"",
  built:"The folder of my first app became a workplace. Every project now has its own folder, its own tests and its own list of known problems.",
  wrong:"My notes have no big problem for this step.",
  fixed:"",
  learned:"", hard:"",
  pics:[],
},
{
  date:"2026-12-27", title:"My first automatic tests", project:"todo",
  built:"Tests that use the to-do app the way a person does, and check the result. They run by themselves in a few seconds.",
  wrong:"While the tests ran, another device in the same network might have been able to read the files of the project.",
  fixed:"The tests now refuse every request that does not come from this computer.",
  learned:"", hard:"",
  pics:[],
},
{
  date:"2026-12-25", title:"A to-do list and a team of agents", project:"todo",
  built:"My first project: a to-do list. The first version was finished in the night of 25 to 26 December. On 26 December I started a team of AI agents with a manager, and they added a count of the tasks that are left. Due dates came on 27 December, the day of the first Git save.",
  wrong:"On 27 December, two problems turned up. With the app open in two tabs, one tab could delete tasks from the other. If saving failed, nobody was told.",
  fixed:"Every change now starts from the latest saved list. If something cannot be saved, the app says so. It also got its own automatic tests.",
  learned:"", hard:"",
  pics:[["todo.jpg","The to-do list, with sample tasks"]],
},
],

fixes: [
{ date:"2026-12-30", project:"website", text:"On an iPhone, the line between two pictures could be hard to move. Now you can drag it anywhere on the picture." },
{ date:"2026-12-30", project:"website", text:"Some signs in a text, such as < and >, made words disappear. Now every text shows exactly as it was written." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: with a finger resting on the screen, the pause button did nothing. Now it always works." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: if your finger moved a tiny bit on a button, the tap could get lost. Now it counts." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: a tap right after a crash could hit a button, and you never saw your score. Taps now wait a moment." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: a finger that was still on the screen after the countdown could start a new game after a crash. Now it cannot." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: a quick double tap on the pause button made the game go on again. Now it stays on pause." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: held sideways, the message for phones without 3D was cut off. Now you can read all of it." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: on a phone that got slower and slower, the game could stop. Now it goes on." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: if the phone was slow for a while, the picture stayed simple forever. Now it gets better again." },
{ date:"2026-12-29", project:"snake-3d", text:"Phone: with the simpler picture, sparks and moving scenery only showed on one side. Now they are on both sides." },
{ date:"2026-12-29", project:"snake-3d", text:"The light around the golden snake flickered in the bends. Now it is calm." },
{ date:"2026-12-29", project:"snake-3d", text:"The golden light was so bright that it hid the shadow of the snake. Now you see both." },
{ date:"2026-12-29", project:"snake-3d", text:"The golden light cut the corners and did not fit the shape of the snake. Now it follows the whole body." },
{ date:"2026-12-29", project:"snake-3d", text:"The golden light flashed at the end of a boost. Now it fades away softly." },
{ date:"2026-12-29", project:"snake-3d", text:"The moving scenery could add to the tiny stops in the game. Now it no longer does." },
{ date:"2026-12-29", project:"snake-3d", text:"When a boost began or ended, the speed changed with a jolt. Now it changes smoothly." },
{ date:"2026-12-29", project:"snake-3d", text:"The tail stopped dead every time the snake ate. Now it only slows down for a moment." },
{ date:"2026-12-29", project:"snake-3d", text:"The game still stopped very shortly at the first food, when the new score came up. Now that stop is much shorter." },
{ date:"2026-12-29", project:"snake-3d", text:"The longer the snake, the harder the computer had to work. A long snake now runs as smoothly as a short one." },
{ date:"2026-12-29", project:"snake-3d", text:"Other keys than Space could also start the game or end a pause. Now only Space does that." },
{ date:"2026-12-29", project:"snake-3d", text:"One press of Space could also press a button on the page. Now it does only one thing." },
{ date:"2026-12-28", project:"snake-3d", text:"A golden apple late in a level made the snake very fast. Now there is a speed limit." },
{ date:"2026-12-28", project:"snake-3d", text:"The game hiccuped at a speed-up, most of all in Space. Now it stays smooth on every level." },
{ date:"2026-12-28", project:"snake-3d", text:"The game froze at the first food, for up to half a second. Now it does not." },
{ date:"2026-12-28", project:"snake-3d", text:"The glow around the board made the game stutter at a speed-up. Now it is ready before you play." },
{ date:"2026-12-28", project:"snake-3d", text:"The snake did not move at an even speed. Now it does." },
{ date:"2026-12-28", project:"snake-3d", text:"The head only turned some time after you pressed a key. Now it starts to turn at once." },
{ date:"2026-12-28", project:"snake-3d", text:"In quick turns, the snake bent in sharp corners. Now its turns are round." },
{ date:"2026-12-28", project:"snake-3d", text:"The snake kept moving when you went to another window, and crashed. Now the game pauses by itself." },
{ date:"2026-12-28", project:"snake-3d", text:"After a click on Restart, pressing Space could wipe out the game you were playing. Now it does not." },
{ date:"2026-12-28", project:"snake-3d", text:"The snake waited for a moment after your first key. Now it starts at once." },
{ date:"2026-12-28", project:"snake-3d", text:"If you made three quick turns, the third was lost. Now all three count." },
{ date:"2026-12-27", project:"snake-3d", text:"The first speed-up froze the game, for up to half a second. Now it does not." },
{ date:"2026-12-27", project:"snake-3d", text:"The streaks and sparks of a speed-up made the game stutter. Now they do not." },
{ date:"2026-12-27", project:"todo", text:"With the list open in two tabs, one tab could erase tasks from the other. Now both keep everything." },
{ date:"2026-12-27", project:"todo", text:"A second tab kept showing an old list. Now it updates by itself." },
{ date:"2026-12-27", project:"todo", text:"If a task could not be saved, nobody told you. Now you see a warning." },
{ date:"2026-12-27", project:"todo", text:"On small phones, part of the page was cut off. Now it fits." },
{ date:"2026-12-26", project:"todo", text:"A very long task could push the delete button out of view. Now long text goes on in the next line." },
{ date:"2026-12-26", project:"todo", text:"The tick boxes were too wide and pushed the tasks to the middle. Now each task is right beside its box." },
],
});
