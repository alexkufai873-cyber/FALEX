import type { GameType } from '../types/falex';

export interface GamePromptItem {
  id: string;
  prompt: string;
  optionA?: string;
  optionB?: string;
  options?: string[];
  placeholder?: string;
}

export const LOVE_QUESTION_CATEGORIES = [
  'Getting to know each other',
  'Memories',
  'Favourite things',
  'Future dreams',
  'Friendship',
  'Communication',
  'Funny questions',
  'Deep conversations',
  'Everyday life',
] as const;

export type LoveQuestionCategory = (typeof LOVE_QUESTION_CATEGORIES)[number];

export interface LoveQuestionItem {
  id: string;
  category: LoveQuestionCategory;
  prompt: string;
}

export const LOVE_QUESTIONS_DB: LoveQuestionItem[] = [
  // Getting to know each other
  { id: 'lq_gtky_1', category: 'Getting to know each other', prompt: 'What was your very first impression of me before we really talked?' },
  { id: 'lq_gtky_2', category: 'Getting to know each other', prompt: 'Which small habit of yours do you think most people never notice?' },
  { id: 'lq_gtky_3', category: 'Getting to know each other', prompt: 'What kind of compliment makes you feel most genuinely seen?' },
  { id: 'lq_gtky_4', category: 'Getting to know each other', prompt: 'What childhood memory still brings you instant comfort?' },
  { id: 'lq_gtky_5', category: 'Getting to know each other', prompt: 'When do you feel most confident and in your element?' },
  { id: 'lq_gtky_6', category: 'Getting to know each other', prompt: 'What is something new you have been curious to learn or try lately?' },
  { id: 'lq_gtky_7', category: 'Getting to know each other', prompt: 'Which song feels like the soundtrack to who you are right now?' },
  { id: 'lq_gtky_8', category: 'Getting to know each other', prompt: 'What is one thing I could do this week that would unexpectedly brighten your day?' },

  // Memories
  { id: 'lq_mem_1', category: 'Memories', prompt: 'Which ordinary day together do you find yourself replaying in your mind?' },
  { id: 'lq_mem_2', category: 'Memories', prompt: 'What moment between us made you realize we had something special?' },
  { id: 'lq_mem_3', category: 'Memories', prompt: 'What is the hardest we have ever laughed together?' },
  { id: 'lq_mem_4', category: 'Memories', prompt: 'Which photo of us is your absolute favourite and why?' },
  { id: 'lq_mem_5', category: 'Memories', prompt: 'What was your favourite trip, walk, or date we have shared so far?' },
  { id: 'lq_mem_6', category: 'Memories', prompt: 'What small surprise from me do you still remember vividly?' },
  { id: 'lq_mem_7', category: 'Memories', prompt: 'If you could relive one hour from our story so far, which hour would you pick?' },
  { id: 'lq_mem_8', category: 'Memories', prompt: 'What song or scent instantly brings back a memory of us?' },

  // Favourite things
  { id: 'lq_fav_1', category: 'Favourite things', prompt: 'What is your all-time comfort meal when you want to feel cared for?' },
  { id: 'lq_fav_2', category: 'Favourite things', prompt: 'What is your favourite thing about the way we spend lazy weekends?' },
  { id: 'lq_fav_3', category: 'Favourite things', prompt: 'Which outfit of mine is your favourite to see me wear?' },
  { id: 'lq_fav_4', category: 'Favourite things', prompt: 'What is your favourite time of day to talk with me?' },
  { id: 'lq_fav_5', category: 'Favourite things', prompt: 'What movie, book, or series could you revisit forever?' },
  { id: 'lq_fav_6', category: 'Favourite things', prompt: 'What is your favourite little ritual that only the two of us share?' },
  { id: 'lq_fav_7', category: 'Favourite things', prompt: 'Which season of the year feels most romantic to you?' },
  { id: 'lq_fav_8', category: 'Favourite things', prompt: 'What is your favourite quality about my personality?' },

  // Future dreams
  { id: 'lq_fut_1', category: 'Future dreams', prompt: 'Where in the world do you picture us waking up on a dream anniversary?' },
  { id: 'lq_fut_2', category: 'Future dreams', prompt: 'What tradition do you hope we still keep ten years from now?' },
  { id: 'lq_fut_3', category: 'Future dreams', prompt: 'What does our ideal home feel like when you walk through the front door?' },
  { id: 'lq_fut_4', category: 'Future dreams', prompt: 'What is one big milestone you are excited for us to celebrate together?' },
  { id: 'lq_fut_5', category: 'Future dreams', prompt: 'What hobby or creative project should we tackle together this year?' },
  { id: 'lq_fut_6', category: 'Future dreams', prompt: 'If we took a spontaneous two-week trip next month, where are we going?' },
  { id: 'lq_fut_7', category: 'Future dreams', prompt: 'What kind of life rhythm makes you feel most peaceful long-term?' },
  { id: 'lq_fut_8', category: 'Future dreams', prompt: 'What is one dream you have never shared out loud before?' },

  // Friendship
  { id: 'lq_frd_1', category: 'Friendship', prompt: 'What makes us such great best friends as well as partners?' },
  { id: 'lq_frd_2', category: 'Friendship', prompt: 'When you have good news, why is it fun telling me first?' },
  { id: 'lq_frd_3', category: 'Friendship', prompt: 'What inside joke between us will never stop being funny?' },
  { id: 'lq_frd_4', category: 'Friendship', prompt: 'How do we bring out the playful side in each other?' },
  { id: 'lq_frd_5', category: 'Friendship', prompt: 'What activity is always better simply because we are doing it together?' },
  { id: 'lq_frd_6', category: 'Friendship', prompt: 'What is something silly you feel completely safe doing only around me?' },
  { id: 'lq_frd_7', category: 'Friendship', prompt: 'How has our friendship grown stronger since we met?' },
  { id: 'lq_frd_8', category: 'Friendship', prompt: 'If we were a duo in a movie, what would our dynamic be?' },

  // Communication
  { id: 'lq_com_1', category: 'Communication', prompt: 'When you are stressed, do you prefer quiet company, advice, or distraction?' },
  { id: 'lq_com_2', category: 'Communication', prompt: 'How do you feel most loved after a long or tiring day?' },
  { id: 'lq_com_3', category: 'Communication', prompt: 'What is the easiest way for me to check in with you when life gets busy?' },
  { id: 'lq_com_4', category: 'Communication', prompt: 'What helps us reconnect fastest if we ever have a misunderstanding?' },
  { id: 'lq_com_5', category: 'Communication', prompt: 'Is there anything you wish we talked about even more openly?' },
  { id: 'lq_com_6', category: 'Communication', prompt: 'What love language speaks loudest to you right now?' },
  { id: 'lq_com_7', category: 'Communication', prompt: 'What kind of text from me during the day always makes you smile?' },
  { id: 'lq_com_8', category: 'Communication', prompt: 'When you go quiet, what is usually happening in your head?' },

  // Funny questions
  { id: 'lq_fun_1', category: 'Funny questions', prompt: 'If we had to compete on a reality cooking show, what dish would doom us?' },
  { id: 'lq_fun_2', category: 'Funny questions', prompt: 'Which of us takes longer to pick a movie and why is it definitely one of us?' },
  { id: 'lq_fun_3', category: 'Funny questions', prompt: 'What weird food combination do you secretly defend?' },
  { id: 'lq_fun_4', category: 'Funny questions', prompt: 'If we switched bodies for 24 hours, what is the first thing you would do?' },
  { id: 'lq_fun_5', category: 'Funny questions', prompt: 'What quirky habit of mine secretly amuses you?' },
  { id: 'lq_fun_6', category: 'Funny questions', prompt: 'Who would survive longer in a zombie apocalypse—and what would the other person be doing?' },
  { id: 'lq_fun_7', category: 'Funny questions', prompt: 'What would the title of a comedy sitcom about our relationship be?' },
  { id: 'lq_fun_8', category: 'Funny questions', prompt: 'Which celebrity would play me in a movie about our love story?' },

  // Deep conversations
  { id: 'lq_deep_1', category: 'Deep conversations', prompt: 'How have I changed the way you look at love or trust?' },
  { id: 'lq_deep_2', category: 'Deep conversations', prompt: 'What are you most proud of yourself for overcoming in the past few years?' },
  { id: 'lq_deep_3', category: 'Deep conversations', prompt: 'When do you feel most deeply understood by me?' },
  { id: 'lq_deep_4', category: 'Deep conversations', prompt: 'What fear or worry feels lighter when you share it with me?' },
  { id: 'lq_deep_5', category: 'Deep conversations', prompt: 'What does emotional safety mean to you in a relationship?' },
  { id: 'lq_deep_6', category: 'Deep conversations', prompt: 'What part of our connection are you most grateful for right now?' },
  { id: 'lq_deep_7', category: 'Deep conversations', prompt: 'In what ways have we grown together since day one?' },
  { id: 'lq_deep_8', category: 'Deep conversations', prompt: 'What promise do you want us to always keep to each other?' },

  // Everyday life
  { id: 'lq_day_1', category: 'Everyday life', prompt: 'What small daily routine with me do you secretly look forward to?' },
  { id: 'lq_day_2', category: 'Everyday life', prompt: 'What is our ideal Friday night after a busy week?' },
  { id: 'lq_day_3', category: 'Everyday life', prompt: 'What chore would you happily trade away forever if I handled it?' },
  { id: 'lq_day_4', category: 'Everyday life', prompt: 'What is your ideal morning together from waking up to noon?' },
  { id: 'lq_day_5', category: 'Everyday life', prompt: 'What meal should we cook together this weekend?' },
  { id: 'lq_day_6', category: 'Everyday life', prompt: 'What playlist or vibe makes our space feel instantly cozy?' },
  { id: 'lq_day_7', category: 'Everyday life', prompt: 'What little errand turns into an adventure when we go together?' },
  { id: 'lq_day_8', category: 'Everyday life', prompt: 'How can we make ordinary Tuesdays feel a little more special?' },
];

export const GAME_DEFINITIONS: {
  type: GameType;
  title: string;
  subtitle: string;
  accent: string;
  rounds: number;
}[] = [
  {
    type: 'truth_or_dare',
    title: 'Truth or Dare +',
    subtitle: 'Ask your partner Truth or Dare, write your own challenge, and reply with text, camera, or photos.',
    accent: 'from-theme-accent to-theme-accent2',
    rounds: 10,
  },
  {
    type: 'know_me',
    title: 'How Well Do You Know Me?',
    subtitle: 'Compare instincts & calculate your live compatibility score.',
    accent: 'from-theme-accent to-theme-accent/70',
    rounds: 6,
  },
  {
    type: 'guess_answer',
    title: 'Guess My Answer',
    subtitle: 'One answers privately, the other predicts for bonus points.',
    accent: 'from-theme-accent2 to-theme-accent',
    rounds: 5,
  },
  {
    type: 'this_or_that',
    title: 'This or That?',
    subtitle: 'Quick-fire choices to see where your minds align.',
    accent: 'from-theme-accent to-theme-accent2',
    rounds: 7,
  },
  {
    type: 'would_you_rather',
    title: 'Would You Rather?',
    subtitle: 'Playful, funny, and thoughtful dilemmas for two.',
    accent: 'from-theme-accent2 to-theme-accent2/75',
    rounds: 6,
  },
  {
    type: 'who_more_likely',
    title: 'Who Is More Likely To?',
    subtitle: 'Point the finger with love and see if you agree.',
    accent: 'from-theme-accent/90 to-theme-accent2',
    rounds: 6,
  },
  {
    type: 'complete_sentence',
    title: 'Complete The Sentence',
    subtitle: 'Finish heartfelt prompts and reveal both thoughts together.',
    accent: 'from-theme-accent to-theme-accent2/80',
    rounds: 5,
  },
];

export const GAME_QUESTIONS_BY_TYPE: Record<GameType, GamePromptItem[]> = {
  truth_or_dare: [
    { id: 'tod_t1', optionA: 'truth', prompt: 'What is a secret crush moment you remember clearly about us?' },
    { id: 'tod_t2', optionA: 'truth', prompt: 'What is one thing I do that always gives you butterflies?' },
    { id: 'tod_t3', optionA: 'truth', prompt: 'What was your very honest thought after our first date?' },
    { id: 'tod_t4', optionA: 'truth', prompt: 'What romantic dream or date idea have you been shy to suggest?' },
    { id: 'tod_t5', optionA: 'truth', prompt: 'Which photo of us makes you smile every single time you see it?' },
    { id: 'tod_d1', optionA: 'dare', prompt: 'Take a selfie right now making your cutest or silliest face!' },
    { id: 'tod_d2', optionA: 'dare', prompt: 'Snap a photo of something around you that reminds you of me.' },
    { id: 'tod_d3', optionA: 'dare', prompt: 'Write a 2-sentence love note on paper and send a photo of it.' },
    { id: 'tod_d4', optionA: 'dare', prompt: 'Show your current view right now with a quick camera snap!' },
    { id: 'tod_d5', optionA: 'dare', prompt: 'Share your favourite throwback photo from your gallery and explain why.' },
  ],
  know_me: [
    {
      id: 'km_1',
      prompt: 'Our ideal rainy Sunday together looks like:',
      options: ['Cozy movie marathon in bed', 'Cooking a big comfort meal', 'Coffee shop & bookstore stroll', 'Board games & music'],
    },
    {
      id: 'km_2',
      prompt: 'Which surprise would melt my heart fastest?',
      options: ['Handwritten love note', 'Spontaneous road trip', 'Surprise dinner at home', 'Flowers or small keepsake'],
    },
    {
      id: 'km_3',
      prompt: 'My go-to drink order when we go out is usually:',
      options: ['Coffee or matcha', 'Sparkling cocktail / mocktail', 'Classic tea or hot chocolate', 'Fresh juice or soda'],
    },
    {
      id: 'km_4',
      prompt: 'When I am overwhelmed, what helps me reset most?',
      options: ['A long quiet hug', 'Talking everything through', 'A walk outside together', 'Distraction and laughter'],
    },
    {
      id: 'km_5',
      prompt: 'Our dream getaway vibe would definitely be:',
      options: ['Warm ocean sunset villa', 'Cozy mountain cabin', 'Bustling art & food city', 'Scenic coastal road trip'],
    },
    {
      id: 'km_6',
      prompt: 'What time of day do I feel most energetic?',
      options: ['Early golden morning', 'Mid-afternoon groove', 'Sunset evening hours', 'Late night owl'],
    },
    {
      id: 'km_7',
      prompt: 'Which kind of date night feels most like "us"?',
      options: ['Stargazing with snacks', 'Dressing up for a new restaurant', 'Late-night drive & playlist', 'Cooking & dancing in the kitchen'],
    },
    {
      id: 'km_8',
      prompt: 'My favourite way to celebrate a milestone is:',
      options: ['Intimate dinner for two', 'Weekend escape somewhere new', 'Capturing photos & writing letters', 'Sharing a joyful toast at home'],
    },
  ],
  guess_answer: [
    { id: 'ga_1', prompt: 'What is the very first thing I noticed about you when we met?', placeholder: 'Type your honest answer...' },
    { id: 'ga_2', prompt: 'If we could teleport anywhere for tonight’s dinner, where would I pick?', placeholder: 'City, restaurant, or memory...' },
    { id: 'ga_3', prompt: 'What is one tiny habit of yours that secretly makes me smile every time?', placeholder: 'Write that sweet detail...' },
    { id: 'ga_4', prompt: 'Which song will always remind me of the two of us?', placeholder: 'Song title or artist...' },
    { id: 'ga_5', prompt: 'What is my absolute favourite comfort food after a long week?', placeholder: 'Name the dish...' },
    { id: 'ga_6', prompt: 'What is one bucket-list experience I most want to do with you?', placeholder: 'Share the adventure...' },
  ],
  this_or_that: [
    { id: 'tot_1', prompt: 'Pick your ideal escape:', optionA: 'Beach', optionB: 'Mountains' },
    { id: 'tot_2', prompt: 'Pick your cozy night vibe:', optionA: 'Movies', optionB: 'Music' },
    { id: 'tot_3', prompt: 'When do you shine brightest?', optionA: 'Morning', optionB: 'Night' },
    { id: 'tot_4', prompt: 'Friday night energy:', optionA: 'Staying home', optionB: 'Going out' },
    { id: 'tot_5', prompt: 'Morning ritual fuel:', optionA: 'Coffee', optionB: 'Tea' },
    { id: 'tot_6', prompt: 'Favourite date season:', optionA: 'Warm summer', optionB: 'Crisp autumn' },
    { id: 'tot_7', prompt: 'Late-night craving:', optionA: 'Sweet dessert', optionB: 'Savoury snack' },
    { id: 'tot_8', prompt: 'Travel style for two:', optionA: 'Planned itinerary', optionB: 'Spontaneous wander' },
    { id: 'tot_9', prompt: 'How we capture memories:', optionA: 'Candid photos', optionB: 'Written journal' },
  ],
  would_you_rather: [
    {
      id: 'wyr_1',
      prompt: 'For our next big trip, would you rather:',
      optionA: 'Spend a week in a glass-roof cabin under northern lights',
      optionB: 'Sail along sunny Mediterranean islands with no schedule',
    },
    {
      id: 'wyr_2',
      prompt: 'In our future home, would you rather have:',
      optionA: 'A private rooftop stargazing lounge',
      optionB: 'A chef-level kitchen with an espresso bar',
    },
    {
      id: 'wyr_3',
      prompt: 'Would you rather:',
      optionA: 'Always know exactly what the other is thinking',
      optionB: 'Get to relive our first date once every year',
    },
    {
      id: 'wyr_4',
      prompt: 'For date night, would you rather:',
      optionA: 'Have a private Michelin chef cook for us at home',
      optionB: 'Attend a secret rooftop concert under city lights',
    },
    {
      id: 'wyr_5',
      prompt: 'Would you rather:',
      optionA: 'Wake up 30 minutes early for slow cuddles every morning',
      optionB: 'Stay up late stargazing on the balcony every night',
    },
    {
      id: 'wyr_6',
      prompt: 'If we won a surprise weekend away, would you rather:',
      optionA: 'Pack in 10 minutes with zero idea where the flight goes',
      optionB: 'Design the ultimate luxury spa & foodie retreat together',
    },
    {
      id: 'wyr_7',
      prompt: 'Would you rather:',
      optionA: 'Only be able to whisper inside jokes across crowded rooms',
      optionB: 'Have a theme song play whenever we walk in together',
    },
  ],
  who_more_likely: [
    { id: 'wml_1', prompt: 'Who is more likely to fall asleep 15 minutes into a movie?' },
    { id: 'wml_2', prompt: 'Who is more likely to plan a surprise getaway in secret?' },
    { id: 'wml_3', prompt: 'Who is more likely to say "I love you" first in the morning?' },
    { id: 'wml_4', prompt: 'Who is more likely to steal the warm side of the blanket?' },
    { id: 'wml_5', prompt: 'Who is more likely to take 50 candid photos of the other person?' },
    { id: 'wml_6', prompt: 'Who is more likely to get overly competitive during board games?' },
    { id: 'wml_7', prompt: 'Who is more likely to tear up at a sweet movie scene?' },
    { id: 'wml_8', prompt: 'Who is more likely to suggest midnight snacks?' },
  ],
  complete_sentence: [
    { id: 'cs_1', prompt: 'My favourite thing about us is...', placeholder: 'Finish the sentence from the heart...' },
    { id: 'cs_2', prompt: 'One place I would love us to visit is...', placeholder: 'Where are we dreaming of...' },
    { id: 'cs_3', prompt: 'A perfect day together would be...', placeholder: 'Describe morning to night...' },
    { id: 'cs_4', prompt: 'You always make me feel safest when...', placeholder: 'Share what means the most...' },
    { id: 'cs_5', prompt: 'Ten years from now, I hope we still...', placeholder: 'Imagine our future...' },
    { id: 'cs_6', prompt: 'The moment I fell hardest for you was when...', placeholder: 'Capture that spark...' },
  ],
};

export const DAILY_CHALLENGES_POOL: { title: string; description: string }[] = [
  {
    title: '60-Second Uninterrupted Hug',
    description: 'Put both phones down and share a full 60-second hug today without rushing or checking the clock.',
  },
  {
    title: 'Three Specific Appreciations',
    description: 'Tell your partner three specific little things they did recently that made your life warmer.',
  },
  {
    title: 'Share a Song That Feels Like Us',
    description: 'Send each other one track today and explain in one sentence why it reminds you of your connection.',
  },
  {
    title: 'Golden Hour Walk',
    description: 'Take a 15-minute phone-free walk together and talk about one dream for next season.',
  },
  {
    title: 'Secret Love Note Drop',
    description: 'Leave a surprise note in Love Notes (or tucked somewhere unexpected) for your partner to find tonight.',
  },
  {
    title: 'Recreate a First-Month Memory',
    description: 'Order the same treat, play the same music, or revisit a spot from your earliest days together.',
  },
  {
    title: 'Ask Before Guessing',
    description: 'Tonight, ask your partner what kind of support they want most—listening, comfort, or fun distraction.',
  },
  {
    title: 'Photo Memory Hunt',
    description: 'Pick one favourite throwback photo of you two and add it to Our Memories with a heartfelt caption.',
  },
  {
    title: 'Screen-Free Dinner or Tea',
    description: 'Share one meal or warm drink today with screens turned face down, focusing purely on each other.',
  },
  {
    title: 'Dream Date Blueprint',
    description: 'Plan one upcoming date together on the Shared Calendar, even if it is a cozy night in this weekend.',
  },
];

export const DAILY_ROMANTIC_MESSAGES: string[] = [
  'Even on the busiest days, you are my favourite place to return to.',
  'Two hearts move better when they slow down for one shared moment.',
  'Every ordinary Tuesday becomes a memory worth keeping with you.',
  'Little acts of tenderness build the kind of love that lasts.',
  'You are both my calmest sanctuary and my favourite adventure.',
  'Notice one small thing your partner does today—and say it out loud.',
  'Love grows in the quiet moments nobody else gets to see.',
  'Here is to another day of choosing each other in small and big ways.',
];

export function getDailyChallengeForDate(dateKey: string): { title: string; description: string } {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 100000;
  }
  return DAILY_CHALLENGES_POOL[hash % DAILY_CHALLENGES_POOL.length];
}

export function getDailyRomanticMessage(dateKey: string): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 17 + dateKey.charCodeAt(i)) % 100000;
  }
  return DAILY_ROMANTIC_MESSAGES[hash % DAILY_ROMANTIC_MESSAGES.length];
}
