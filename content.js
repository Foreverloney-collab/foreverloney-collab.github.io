// The words of the website, but not the journal. The entries and the patch notes
// are in the folder "journal", in one file for each year.

// The years that have a file in the folder "journal", the newest first.
const YEARS = [2026];

// ---- Home page ----

const WHO = "I am a beginner, and I build real things with AI.";
const HOW = "I decide what to build, choose and test. The AI, Claude, writes the code. This is the journal of how I learn it.";
const NOW = "This website.";

// Why the owner does this. Only the owner's own words.
const GOAL = "My goal is to learn to work with AI well enough to build my own things, like games, websites, simulations and videos, instead of using what's already out there. I'm giving it a year, and I don't plan on stopping after that.";

// What comes next. Only plans: nothing here is built yet.
const NEXT = [
{ title:"The snake game as an app", text:"My friends will be able to install it on their phones from this website." },
{ title:"My AI on my phone", text:"I want to check on the work of my AI from my phone." },
];

// ---- Milestones ----
//
// The big moments, the newest first. Only a real first or a big change belongs here.
//   why:   why it mattered, short, only in the owner's own words. While
//          it is empty, the page leaves it out.
//   entry: the title of the journal entry that tells more.

const MILESTONES = [
{ date:"2026-12-30", title:"This website is built", why:"I'm making this for myself, and for my family. I don't always have time to call. If they ever wonder how I'm doing or what I'm working on, they can see it here. It's just for fun right now, but maybe someday it'll be something more.", pic:"website.jpg", alt:"The first page of this website", entry:"My first days" },
{ date:"2026-12-29", title:"The snake game is made for phones", why:"My lady asked if it could go on her phone. That's where the idea came from, so she'll be the first person I send it to.", pic:"phone.jpg", alt:"The snake game in the size of a phone", entry:"The snake game fits in a pocket" },
{ date:"2026-12-28", title:"From seven agents to one builder and one reviewer", why:"Work got quicker, with less to review and fix. I'm still deciding whether it's as thorough.", pic:"team.jpg", alt:"The names of the seven agents, and of the two that are left", entry:"From seven agents to one builder" },
{ date:"2026-12-28", title:"My agents get their own 3D city", why:"I'd rather treat AI as a partner, more than just a tool. Giving my agents personalities is part of that. If AI ever does form its own opinions, I hope it would be thankful.", pic:"home.jpg", alt:"The home of the researcher in the 3D city, with its roof off", entry:"An office becomes a city" },
{ date:"2026-12-27", title:"My first 3D game", why:"I was excited. The old snake was only about how long you could get. Now there are portals, lava and fruit that does different things, so there's a goal in mind.", pic:"snake-3d-first.jpg", alt:"A green snake on a board in 3D", entry:"The snake goes 3D" },
{ date:"2026-12-27", title:"My first game, the flat snake", why:"I picked snake because it was small and simple. It was just an experiment, and I wasn't thinking about releasing it.", pic:"snake-flat.jpg", alt:"A snake made of flat green squares", entry:"My first game" },
{ date:"2026-12-26", title:"My first team of AI agents", why:"I worried that one AI in charge of everything would make decisions I didn't want. So I gave each agent its own role, like a team of specialists who question each other.", pic:"office.jpg", alt:"The agents at their desks, in the 3D office I built later", entry:"A to-do list and a team of agents" },
{ date:"2026-12-25", title:"My first project, the to-do app", why:"This was my practice run. It got me familiar with VS Code and taught me how to talk to my agents and keep them organized.", pic:"todo-first.jpg", alt:"The first version of the to-do list, with sample tasks", entry:"A to-do list and a team of agents" },
];

// ---- Projects ----
//
// Each project also has a page of its own: project-<id>.html.
//   play:  a link that opens the project
//   install: on a phone, a link that opens it with the way to install it
//   steps: the progress pictures, the oldest first: file, date, text

const PROJECTS = [
{ id:"snake-3d", name:"Snake 3D", status:"Working", pic:"snake-now.jpg", play:"snake/index.html", install:"snake/index.html#install",
  text:"A snake game in 3D, with five levels, cherries, golden apples, portals and spreading lava. Made for computers and phones, but not yet tried on a real phone.",
  steps:[
    ["snake-3d-first.jpg", "2026-12-27", "The first version: a board, a snake and one kind of food"],
    ["space-before.jpg", "2026-12-27", "Five levels with obstacles. This is Space"],
    ["space-after.jpg", "2026-12-27", "Every level gets its own landscape"],
    ["lava-before.jpg", "2026-12-28", "A bigger board and better light"],
    ["lava-after.jpg", "2026-12-28", "Lava that spreads during the game"],
    ["light-after.jpg", "2026-12-29", "The golden snake, with a soft light and a clear shadow"],
    ["phone.jpg", "2026-12-29", "The game in the size of a phone"],
    ["snake-now.jpg", "2026-12-29", "Space again, now with portals, cherries and golden apples"],
  ] },
{ id:"city", name:"Agent city", status:"Demo only", pic:"home.jpg",
  text:"A small 3D city where my first seven AI agents live. It plays a demo, and does not show real work yet.",
  steps:[
    ["office.jpg", "2026-12-27", "The first version: an office with seven desks"],
    ["home.jpg", "2026-12-28", "The office becomes a city. This is the home of the researcher"],
  ] },
{ id:"todo", name:"To-do app", status:"Working", pic:"todo.jpg",
  text:"My first project. A list of tasks with due dates that warns you when something cannot be saved.",
  steps:[
    ["todo-first.jpg", "2026-12-26", "The first version, finished in the night of 25 to 26 December, with the task counter from the evening after. The first Git save was on 27 December"],
    ["todo.jpg", "2026-12-27", "Tasks can have a due date"],
  ] },
{ id:"snake", name:"Snake", status:"Working", pic:"snake-shaded.jpg",
  text:"My first game. A flat snake that only looks round. The 3D version grew out of it.",
  steps:[
    ["snake-flat.jpg", "2026-12-27", "The first version: plain squares"],
    ["snake-shaded.jpg", "2026-12-27", "Shading makes the snake look round"],
  ] },
{ id:"website", name:"This website", status:"In progress", pic:"website.jpg",
  text:"The journal you are reading. It is made with plain HTML, CSS and JavaScript.",
  steps:[
    ["website-first.jpg", "2026-12-30", "The first version, with a journal and the snake game"],
    ["website.jpg", "2026-12-30", "A new first page that shows all my projects"],
  ] },
];

// ---- How I work ----

// How the AI team changed, oldest first.
const STAGES = [
{ when:"26 December 2026, evening", title:"A manager and four agents", team:["Manager","Researcher","Worker","Reviewer","Tester"],
  text:"The manager planned the work and gave it to the others. Only the worker could change files." },
{ when:"27 December 2026, early morning", title:"Two agents that decide", team:["Manager","Researcher","Worker","Reviewer","Tester","Decider: what","Decider: how"],
  text:"One decided what to build and the other how to build it. They were only used when there was a real choice." },
{ when:"27 December 2026, morning", title:"Rules, tests and a list of problems", team:["Manager","Researcher","Worker","Reviewer","Tester","Decider: what","Decider: how"],
  text:"Mistakes became rules, such as always checking a page on a very small screen. Automatic tests came in, and known problems went on a list." },
{ when:"27 December 2026, evening", title:"A small team for small changes", team:["Manager","Worker"],
  text:"Tasks took too long. From then on, a small change only needed the worker and the automatic tests. Big features still used the full team." },
{ when:"28 December 2026 until now", title:"One builder and one reviewer", team:["Builder","Reviewer"],
  text:"One AI plans, builds and tests. I approve the plan for every bigger change. A second AI checks each finished feature. A researcher helps only when I ask." },
];

// ---- Credits ----

// What comes from others, and what does not. The full licenses are in credits.js.
const CREDITS = [
{ title:"Babylon.js", label:"From others", license:true,
  text:"The 3D pictures of the snake game are drawn with Babylon.js, version 9.40.0. It is the official file, not changed. Copyright 2023 The Babylon.js team. It is free to use under the Apache License 2.0. You find it at www.babylonjs.com.",
  more:"Babylon.js itself holds small pieces by others. These have their licenses below: FidelityFX Super Resolution by AMD, the ACES colours by Stephen Hill, parts of three.js, glsl-inverse, and Linearly Transformed Cosines. Neutral tone mapping by the Khronos Group is under the Apache License 2.0 too. It also names noise by Morgan McGuire (shadertoy.com/view/4dS3Wd), noise from shadertoy.com/view/4lB3zz, QSlim and jsTGALoader. There may be more." },
{ title:"Code, pictures, icons and sounds", label:"Made for this website",
  text:"Claude, an AI by Anthropic, wrote the code of the website and of the games, and drew the icons. I decided what to build. The pictures are screenshots of my own projects. The sounds are made by the code while you play, so there are no recordings.",
  more:"There are no fonts here either. Your phone or computer shows the text with its own." },
{ title:"Names of others", label:"Good to know",
  text:"Names such as Babylon.js, Claude, iPhone, Android and Brave belong to their owners. These companies do not run, sponsor or approve this website.",
  more:"This website and the game do not track you. Your scores and settings stay in your own browser. GitHub, which shows this website to you, can see the address of your internet connection, as every host can." },
];
