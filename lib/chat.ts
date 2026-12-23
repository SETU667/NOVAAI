export const modes = [
  "General AI",
  "Code Architect",
  "Task & Automation",
] as const;
export type Mode = (typeof modes)[number];
export type Message = { role: "user" | "assistant"; content: string };
export type Thread = { id: string; mode: Mode; messages: Message[] };
export const actions = [
  [
    "Write a Python script",
    "Write a Python automation script to organize my Downloads folder by file extension. Start with a dry run.",
  ],
  [
    "Explain NOVA’s architecture",
    "Explain how NOVA’s architecture works, from voice input to streaming and readback.",
  ],
  [
    "Debug a code snippet",
    "Help me debug a code snippet. Ask for the code, the error message and the expected result.",
  ],
  [
    "Plan a study schedule",
    "Plan a technical study schedule for one week of interview preparation, with two hours each evening.",
  ],
];
