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
      text: "Thank you for checking in, even on a difficult day. Would you like to tell me what you are struggling with?",
    },
    {
      id: "struggling-3",
      text: "I'm here for you. Is there anything that I can do for you to comfort you right now?",
    },
    {
      id: "struggling-4",
      text: "Hard days can feel overwhelming. What would feel most supportive to you in this moment?",
    },
    {
      id: "struggling-5",
      text: "Would you like to describe what you're noticing in your body or mind right now? Maybe I can help.",
    },
  ],
  low: [
    {
      id: "low-1",
      text: "Thank you for telling me how you're feeling. Is there anything specific that's been draining your energy lately?",
    },
    {
      id: "low-2",
      text: "Low days can feel heavy. What's one small, kind thing you could offer yourself right now?",
    },
    {
      id: "low-3",
      text: "Would you like to share what's been on your mind? Perhaps I can offer some support.",
    },
    {
      id: "low-4",
      text: "When you say you're feeling low, is it more that you're physically drained, emotionally down, or a little of both?",
    },
    {
      id: "low-5",
      text: "Have there been any moments lately when you've felt a little better, even briefly? If so, what was different about those times?",
    },
  ],
  okay: [
    {
      id: "okay-1",
      text: "Okay is a decent place to be. Is there anything you'd like to talk about? What sorts of things do you think could make it a “good” day?",
    },
    {
      id: "okay-2",
      text: "What easy or hard moments have occurred today? Maybe we can figure out how to make more days “good” or even “great” for you.",
    },
    {
      id: "okay-3",
      text: "Is there anything you're looking forward to, even something small? Maybe that will help lift you up a bit more.",
    },
    {
      id: "okay-4",
      text: "How have your symptoms felt today compared with your average days? Is it a step in the right direction for you?",
    },
    {
      id: "okay-5",
      text: "Is there anything on your mind you'd like to talk to me about? Perhaps we can move towards feeling “good” or “great”.",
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
      text: "Fantastic! What’s one moment from today you'd like to remember?",
    },
    {
      id: "good-4",
      text: "Good days are worth noticing. What does feeling good look like for you?",
    },
    {
      id: "good-5",
      text: "So glad to hear it! Is there anything about today you'd like to share?",
    },
  ],
  great: [
    {
      id: "great-1",
      text: "That's wonderful to hear! What's been bringing you joy today?",
    },
    {
      id: "great-2",
      text: "I'm so glad you're feeling great! What would you like to remember about how today feels?",
    },
    {
      id: "great-3",
      text: "Moments like this matter. What feels different about today?",
    },
    {
      id: "great-4",
      text: "Awesome to hear that! Is there something about today you'd like to celebrate?",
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
