export type CheckinFeeling =
  | "struggling"
  | "low"
  | "okay"
  | "good"
  | "great";

export type CheckinPrompt = {
  id: string;
  text: string;
};

export const checkinPrompts: Record<CheckinFeeling, CheckinPrompt[]> = {
  struggling: [
    {
      id: "struggling-1",
      text: "I'm sorry today feels hard. Would it help to share what's weighing on you most right now?",
    },
    {
      id: "struggling-2",
      text: "Thank you for checking in, even on a difficult day. What has felt hardest so far, if you'd like to put it into words?",
    },
    {
      id: "struggling-3",
      text: "I'm here with you. Is there anything that might bring you even a little comfort right now?",
    },
    {
      id: "struggling-4",
      text: "Hard days can feel overwhelming. What would feel most supportive to you in this moment?",
    },
    {
      id: "struggling-5",
      text: "Would you like to describe what you're noticing in your body or mind right now, without needing to fix anything?",
    },
  ],
  low: [
    {
      id: "low-1",
      text: "Thank you for being honest about how you're feeling. Is there anything that's been draining your energy lately?",
    },
    {
      id: "low-2",
      text: "Low days can feel heavy. What's one small, kind thing you could offer yourself today?",
    },
    {
      id: "low-3",
      text: "Would you like to share what's been on your mind as you've been feeling low?",
    },
    {
      id: "low-4",
      text: "What would a gentle pace look like for you today?",
    },
    {
      id: "low-5",
      text: "Is there anything you've noticed about how today has unfolded, simply as an observation?",
    },
  ],
  okay: [
    {
      id: "okay-1",
      text: "Okay is a perfectly good place to be. Is there anything you'd like to reflect on today?",
    },
    {
      id: "okay-2",
      text: "What has today held so far, the easier moments and the harder ones?",
    },
    {
      id: "okay-3",
      text: "Is there anything you're looking forward to, even something small?",
    },
    {
      id: "okay-4",
      text: "How has your energy felt today compared with recent days?",
    },
    {
      id: "okay-5",
      text: "Is there anything on your mind you'd like to put into words?",
    },
  ],
  good: [
    {
      id: "good-1",
      text: "I'm glad you're feeling good today! Is there anything you've noticed that might have contributed to that?",
    },
    {
      id: "good-2",
      text: "It's lovely to hear you're feeling good. What has felt most enjoyable or meaningful today?",
    },
    {
      id: "good-3",
      text: "What's one moment from today you'd like to remember?",
    },
    {
      id: "good-4",
      text: "Good days are worth noticing. How does feeling good show up for you right now?",
    },
    {
      id: "good-5",
      text: "Is there anything about today you'd like to savour?",
    },
  ],
  great: [
    {
      id: "great-1",
      text: "That's wonderful to hear! What's been bringing you joy today?",
    },
    {
      id: "great-2",
      text: "I'm so glad you're feeling great. What would you like to remember about how today feels?",
    },
    {
      id: "great-3",
      text: "Moments like this matter. What feels different about today?",
    },
    {
      id: "great-4",
      text: "What's something you've enjoyed or connected with today?",
    },
    {
      id: "great-5",
      text: "Is there something about today you'd like to celebrate?",
    },
  ],
};

export function pickCheckinPrompt(
  feeling: CheckinFeeling,
  lastPromptId?: string | null,
): CheckinPrompt {
  const prompts = checkinPrompts[feeling];
  const choices =
    prompts.length > 1
      ? prompts.filter((prompt) => prompt.id !== lastPromptId)
      : prompts;
  return choices[Math.floor(Math.random() * choices.length)];
}
