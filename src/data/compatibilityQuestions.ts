import type {
  CompatibilityCategoryMeta,
  CompatibilityCategoryScore,
  CompatibilityComparisonItem,
  CompatibilityComparisonReport,
  CompatibilityQuestion,
} from '../types/falex';

export const COMPATIBILITY_CATEGORIES: CompatibilityCategoryMeta[] = [
  {
    id: 'love_languages',
    title: 'Love Languages',
    shortTitle: 'Love Languages',
    description: 'How you naturally express care and feel most deeply loved.',
  },
  {
    id: 'communication',
    title: 'Communication',
    shortTitle: 'Communication',
    description: 'How you listen, share feelings, and navigate tricky moments.',
  },
  {
    id: 'personality',
    title: 'Personality',
    shortTitle: 'Personality',
    description: 'Your energy rhythms, spontaneity, and everyday outlook.',
  },
  {
    id: 'trust_understanding',
    title: 'Trust and Understanding',
    shortTitle: 'Trust',
    description: 'How you build safety, honesty, and mutual reassurance.',
  },
  {
    id: 'future_goals',
    title: 'Future Goals',
    shortTitle: 'Future Goals',
    description: 'Your shared vision for home, growth, milestones, and adventure.',
  },
  {
    id: 'lifestyle',
    title: 'Lifestyle',
    shortTitle: 'Lifestyle',
    description: 'Daily habits, home atmosphere, finances, and weekend pace.',
  },
  {
    id: 'emotional_connection',
    title: 'Emotional Connection',
    shortTitle: 'Emotional',
    description: 'Closeness, vulnerability, empathy, and emotional support.',
  },
  {
    id: 'fun_interests',
    title: 'Fun and Interests',
    shortTitle: 'Fun & Interests',
    description: 'Shared hobbies, humor, playfulness, and favorite dates.',
  },
];

export const COMPATIBILITY_QUESTIONS: CompatibilityQuestion[] = [
  // =========================================================================
  // 1. LOVE LANGUAGES (10 questions)
  // =========================================================================
  {
    id: 'll_01',
    categoryId: 'love_languages',
    topic: 'Feeling Appreciated',
    prompt: 'After a long week, what makes you feel most loved by your partner?',
    choices: [
      { id: 'A', label: 'Heartfelt words telling me how proud they are of me', cluster: 'expressive', summary: 'Words of affirmation' },
      { id: 'B', label: 'Putting phones away for uninterrupted time together', cluster: 'presence', summary: 'Undivided quality time' },
      { id: 'C', label: 'A long hug, cuddling, or comforting touch', cluster: 'presence', summary: 'Physical closeness' },
      { id: 'D', label: 'Taking a chore off my plate or bringing a thoughtful treat', cluster: 'supportive', summary: 'Helpful acts & small surprises' },
    ],
    conversationStarter: 'Ask each other: "What is one small gesture I can do this week that would make you feel especially seen?"',
  },
  {
    id: 'll_02',
    categoryId: 'love_languages',
    topic: 'Showing Affection',
    prompt: 'When you want to show your partner you care, what comes most naturally to you?',
    choices: [
      { id: 'A', label: 'Writing a sweet text or complimenting them out loud', cluster: 'expressive', summary: 'Expressive words & compliments' },
      { id: 'B', label: 'Planning a cozy hangout or walk just for the two of us', cluster: 'presence', summary: 'Dedicated quality time' },
      { id: 'C', label: 'Holding their hand, kissing their forehead, or sitting close', cluster: 'presence', summary: 'Warm physical affection' },
      { id: 'D', label: 'Making their favorite meal, tea, or picking up something they needed', cluster: 'supportive', summary: 'Thoughtful service & gifts' },
    ],
    conversationStarter: 'Talk about how you each naturally give love versus how you love receiving it.',
  },
  {
    id: 'll_03',
    categoryId: 'love_languages',
    topic: 'Birthday Surprises',
    prompt: 'Which birthday gesture from your partner would touch your heart the most?',
    choices: [
      { id: 'A', label: 'A handwritten letter filled with favorite memories of us', cluster: 'expressive', summary: 'Personal heartfelt letter' },
      { id: 'B', label: 'A full day planned together with no distractions', cluster: 'presence', summary: 'Shared full-day experience' },
      { id: 'C', label: 'A meaningful keepsake gift they noticed I had been eyeing', cluster: 'supportive', summary: 'Thoughtful meaningful gift' },
      { id: 'D', label: 'Waking up to breakfast made for me and zero errands to run', cluster: 'supportive', summary: 'Caring acts of service' },
    ],
    conversationStarter: 'Share your favorite birthday memory or one small detail that makes celebrations feel magical to you.',
  },
  {
    id: 'll_04',
    categoryId: 'love_languages',
    topic: 'Greeting Rituals',
    prompt: 'When you reunite after being apart all day, what greeting feels best?',
    choices: [
      { id: 'A', label: 'An enthusiastic "I missed you!" and hearing about their day', cluster: 'expressive', summary: 'Warm verbal welcome' },
      { id: 'B', label: 'A ten-second hug and a kiss before saying anything else', cluster: 'presence', summary: 'Long welcoming embrace' },
      { id: 'C', label: 'Sitting down right away together over a drink or snack', cluster: 'presence', summary: 'Immediate catch-up together' },
      { id: 'D', label: 'Coming home to a tidy space or dinner already started', cluster: 'supportive', summary: 'Prepared welcoming care' },
    ],
    conversationStarter: 'Create a mini 30-second reunion ritual you both look forward to every day.',
  },
  {
    id: 'll_05',
    categoryId: 'love_languages',
    topic: 'Tough Day Comfort',
    prompt: 'When you are stressed or exhausted, what gesture melts the tension fastest?',
    choices: [
      { id: 'A', label: 'Reassuring words reminding me we are a team', cluster: 'expressive', summary: 'Encouraging reassurance' },
      { id: 'B', label: 'Just sitting quietly together while holding hands', cluster: 'presence', summary: 'Quiet comforting presence' },
      { id: 'C', label: 'A shoulder rub or curling up together on the couch', cluster: 'presence', summary: 'Soothing physical touch' },
      { id: 'D', label: 'Handling dinner, dishes, or errands without me asking', cluster: 'supportive', summary: 'Practical relief & care' },
    ],
    conversationStarter: 'Next time either of you has a rough day, try asking: "Do you want comfort, help, or a distraction?"',
  },
  {
    id: 'll_06',
    categoryId: 'love_languages',
    topic: 'Little Things',
    prompt: 'Which everyday "little thing" makes you smile the biggest?',
    choices: [
      { id: 'A', label: 'Random midday voice notes or "thinking of you" texts', cluster: 'expressive', summary: 'Midday affectionate messages' },
      { id: 'B', label: 'An impromptu 15-minute evening walk with no rush', cluster: 'presence', summary: 'Spontaneous shared moments' },
      { id: 'C', label: 'A gentle touch on the back when passing in the kitchen', cluster: 'presence', summary: 'Casual loving touch' },
      { id: 'D', label: 'Surprising me with my favorite snack from the store', cluster: 'supportive', summary: 'Small thoughtful treats' },
    ],
    conversationStarter: 'Pick one "little thing" from this list to surprise your partner with sometime this week.',
  },
  {
    id: 'll_07',
    categoryId: 'love_languages',
    topic: 'Public Affection',
    prompt: 'How do you feel about showing affection when you are out in public?',
    choices: [
      { id: 'A', label: 'I love holding hands, quick kisses, and staying close', cluster: 'presence', summary: 'Open physical closeness' },
      { id: 'B', label: 'Warm hand-holding and subtle touches feel just right', cluster: 'presence', summary: 'Gentle subtle affection' },
      { id: 'C', label: 'Kind compliments and supportive words mean more than PDA', cluster: 'expressive', summary: 'Warm words over PDA' },
      { id: 'D', label: 'I prefer keeping big affection private and cozy at home', cluster: 'supportive', summary: 'Private at-home romance' },
    ],
    conversationStarter: 'Check in on what feels comfortable and flattering for both of you around friends or in public.',
  },
  {
    id: 'll_08',
    categoryId: 'love_languages',
    topic: 'Apology Language',
    prompt: 'After a small misunderstanding, what helps you feel truly reconciled?',
    choices: [
      { id: 'A', label: 'Hearing a sincere, specific "I am sorry" and why', cluster: 'expressive', summary: 'Clear heartfelt apology' },
      { id: 'B', label: 'Sharing a warm hug and sitting close again', cluster: 'presence', summary: 'Reconnecting through touch' },
      { id: 'C', label: 'Spending calm, intentional time together afterward', cluster: 'presence', summary: 'Calm reconnection time' },
      { id: 'D', label: 'Seeing thoughtful effort to do things differently next time', cluster: 'supportive', summary: 'Action-backed follow-through' },
    ],
    conversationStarter: 'Discuss what helps each of you feel like a disagreement is truly closed with warmth.',
  },
  {
    id: 'll_09',
    categoryId: 'love_languages',
    topic: 'Digital Romance',
    prompt: 'When you are apart during the day, what message from your partner feels best?',
    choices: [
      { id: 'A', label: 'A sweet paragraph or compliment saved just for me', cluster: 'expressive', summary: 'Sweet written love notes' },
      { id: 'B', label: 'A quick audio call or voice note just to hear their voice', cluster: 'presence', summary: 'Hearing each other’s voice' },
      { id: 'C', label: 'A cute photo or meme saying "this reminded me of you"', cluster: 'expressive', summary: 'Playful shared reminders' },
      { id: 'D', label: 'Checking in to coordinate dinner or something helpful for later', cluster: 'supportive', summary: 'Thoughtful planning ahead' },
    ],
    conversationStarter: 'Notice what kind of midday check-in brightens each other’s workday most.',
  },
  {
    id: 'll_10',
    categoryId: 'love_languages',
    topic: 'Romantic Evenings',
    prompt: 'What turns an ordinary evening into a deeply romantic night for you?',
    choices: [
      { id: 'A', label: 'Deep pillow talk and sharing dreams or gratitude', cluster: 'expressive', summary: 'Deep intimate conversation' },
      { id: 'B', label: 'Dancing slowly in the living room or cuddling by candlelight', cluster: 'presence', summary: 'Physical closeness & ambiance' },
      { id: 'C', label: 'Cooking dinner side by side with music playing', cluster: 'presence', summary: 'Shared hands-on evening' },
      { id: 'D', label: 'Being surprised with everything thoughtfully set up for me', cluster: 'supportive', summary: 'Thoughtful planned surprise' },
    ],
    conversationStarter: 'Plan a simple 1-hour romantic evening at home inspired by both of your choices.',
  },

  // =========================================================================
  // 2. COMMUNICATION (10 questions)
  // =========================================================================
  {
    id: 'cm_01',
    categoryId: 'communication',
    topic: 'Handling Disagreements',
    prompt: 'When a tension or disagreement comes up, what is your natural first instinct?',
    choices: [
      { id: 'A', label: 'Talk it through right away while everything is fresh', cluster: 'direct', summary: 'Immediate open dialogue' },
      { id: 'B', label: 'Take 15–20 minutes to breathe, then discuss it calmly', cluster: 'reflective', summary: 'Brief pause then calm talk' },
      { id: 'C', label: 'Write down or text my feelings first so I say them gently', cluster: 'reflective', summary: 'Thoughtful written expression' },
      { id: 'D', label: 'Look for common ground and lighten tension before diving in', cluster: 'gentle', summary: 'Warm de-escalation first' },
    ],
    conversationStarter: 'Agree on a gentle "pause phrase" if one of you needs 15 minutes to cool down while the other prefers talking sooner.',
  },
  {
    id: 'cm_02',
    categoryId: 'communication',
    topic: 'Listening Style',
    prompt: 'When you share a problem with your partner, what do you usually want first?',
    choices: [
      { id: 'A', label: 'Just empathy and a warm "that sounds really hard"', cluster: 'gentle', summary: 'Empathy before solutions' },
      { id: 'B', label: 'Thoughtful questions to help me unpack how I feel', cluster: 'reflective', summary: 'Reflective listening' },
      { id: 'C', label: 'Practical ideas and brainstorming together', cluster: 'direct', summary: 'Collaborative problem-solving' },
      { id: 'D', label: 'A reassuring hug and a bit of humor to lift my mood', cluster: 'gentle', summary: 'Comfort & uplifting warmth' },
    ],
    conversationStarter: 'Practice starting vents with: "Right now I mostly need listening" or "Help me brainstorm this."',
  },
  {
    id: 'cm_03',
    categoryId: 'communication',
    topic: 'Daily Check-ins',
    prompt: 'How much talking do you enjoy on a typical weekday evening?',
    choices: [
      { id: 'A', label: 'Detailed recaps — I love hearing every little story', cluster: 'direct', summary: 'Detailed daily storytelling' },
      { id: 'B', label: 'Highlights of the day plus one meaningful question', cluster: 'reflective', summary: 'Curated highlights & depth' },
      { id: 'C', label: 'Short chat at first, then relaxed comfortable silence together', cluster: 'gentle', summary: 'Easy chat + cozy quiet' },
      { id: 'D', label: 'Light playful banter while doing something together', cluster: 'gentle', summary: 'Playful activity-based chat' },
    ],
    conversationStarter: 'Share how much quiet unwind time vs. talk time helps you recharge after work.',
  },
  {
    id: 'cm_04',
    categoryId: 'communication',
    topic: 'Giving Feedback',
    prompt: 'If something small bothers you, how do you prefer to bring it up?',
    choices: [
      { id: 'A', label: 'Mention it directly and kindly right when I notice it', cluster: 'direct', summary: 'Direct & timely honesty' },
      { id: 'B', label: 'Wait for a relaxed moment when neither of us is rushed', cluster: 'reflective', summary: 'Well-timed gentle talk' },
      { id: 'C', label: 'Frame it softly around how I felt rather than blaming', cluster: 'gentle', summary: 'Soft "I feel" framing' },
      { id: 'D', label: 'Let tiny things slide unless it becomes a pattern', cluster: 'gentle', summary: 'Pick-your-battles patience' },
    ],
    conversationStarter: 'Ask your partner: "What tone or timing makes it easiest for you to hear gentle feedback?"',
  },
  {
    id: 'cm_05',
    categoryId: 'communication',
    topic: 'Texting Rhythm',
    prompt: 'What is your ideal texting style when you are both busy during the day?',
    choices: [
      { id: 'A', label: 'Frequent quick updates and funny thoughts throughout the day', cluster: 'direct', summary: 'Steady playful updates' },
      { id: 'B', label: 'A sweet morning message and a thoughtful midday check-in', cluster: 'gentle', summary: 'Consistent anchor check-ins' },
      { id: 'C', label: 'Minimal texting while working, saving stories for tonight', cluster: 'reflective', summary: 'Focused day, rich evening talk' },
      { id: 'D', label: 'Voice notes whenever I have a spare minute', cluster: 'direct', summary: 'Expressive voice notes' },
    ],
    conversationStarter: 'Align on texting expectations during busy workdays so neither of you ever feels ignored or rushed.',
  },
  {
    id: 'cm_06',
    categoryId: 'communication',
    topic: 'Making Decisions Together',
    prompt: 'When choosing plans or making a shared decision, what works best for you?',
    choices: [
      { id: 'A', label: 'Narrow down to two options and decide quickly together', cluster: 'direct', summary: 'Decisive & streamlined' },
      { id: 'B', label: 'Discuss pros, cons, and feelings before locking it in', cluster: 'reflective', summary: 'Thoughtful thorough weighing' },
      { id: 'C', label: 'Take turns choosing so both styles get equal spotlight', cluster: 'gentle', summary: 'Fair turn-taking' },
      { id: 'D', label: 'Go with what excites the other person most in the moment', cluster: 'gentle', summary: 'Flexible & accommodating' },
    ],
    conversationStarter: 'Use the "5-3-1 rule" next time you pick dinner or a weekend movie: one lists 5, the other picks 3, first picks 1!',
  },
  {
    id: 'cm_07',
    categoryId: 'communication',
    topic: 'Body Language & Cues',
    prompt: 'How easy is it for you to tell when your partner has something on their mind?',
    choices: [
      { id: 'A', label: 'I notice tiny shifts in tone or expression right away', cluster: 'reflective', summary: 'Highly attuned to cues' },
      { id: 'B', label: 'I usually ask gently if anything feels off just in case', cluster: 'gentle', summary: 'Gentle proactive check-ins' },
      { id: 'C', label: 'I prefer when people tell me directly instead of guessing', cluster: 'direct', summary: 'Prefers clear verbal cues' },
      { id: 'D', label: 'I give them breathing room and let them open up when ready', cluster: 'reflective', summary: 'Patient respectful space' },
    ],
    conversationStarter: 'Share one subtle sign that shows you are feeling quiet or tired rather than upset.',
  },
  {
    id: 'cm_08',
    categoryId: 'communication',
    topic: 'Hard Conversations',
    prompt: 'Where do big, meaningful conversations go smoothest for you?',
    choices: [
      { id: 'A', label: 'Side-by-side on a quiet walk or drive', cluster: 'gentle', summary: 'Side-by-side relaxed walk' },
      { id: 'B', label: 'Face-to-face on the couch with full eye contact', cluster: 'direct', summary: 'Focused face-to-face talk' },
      { id: 'C', label: 'Over cozy tea or late-night pillow talk', cluster: 'reflective', summary: 'Cozy unhurried evening setting' },
      { id: 'D', label: 'Starting with written notes so neither of us forgets a point', cluster: 'reflective', summary: 'Structured thoughtful notes' },
    ],
    conversationStarter: 'Find your favorite "safe space" spot for important talks—whether it is a walk, a drive, or the sofa.',
  },
  {
    id: 'cm_09',
    categoryId: 'communication',
    topic: 'Humor in Tension',
    prompt: 'How do you feel about gentle humor during a minor disagreement?',
    choices: [
      { id: 'A', label: 'A playful smile helps us remember we are on the same side', cluster: 'gentle', summary: 'Warmth & light humor' },
      { id: 'B', label: 'Once we understand each other, humor is welcome', cluster: 'reflective', summary: 'Clarity first, then humor' },
      { id: 'C', label: 'I prefer staying sincere until the issue is fully resolved', cluster: 'direct', summary: 'Sincere focus until settled' },
      { id: 'D', label: 'An inside joke can reset the whole mood instantly', cluster: 'gentle', summary: 'Inside jokes reset the mood' },
    ],
    conversationStarter: 'Come up with a lighthearted code word that reminds you both "we are on the same team."',
  },
  {
    id: 'cm_10',
    categoryId: 'communication',
    topic: 'Sharing Dreams',
    prompt: 'How often do you enjoy talking about big hopes, ideas, and "what ifs"?',
    choices: [
      { id: 'A', label: 'All the time — daydreaming together energizes me', cluster: 'expressive', summary: 'Frequent shared daydreaming' },
      { id: 'B', label: 'During slow weekends, road trips, and late-night talks', cluster: 'reflective', summary: 'Deep unhurried dream talks' },
      { id: 'C', label: 'When we pair dreams with practical next steps', cluster: 'direct', summary: 'Actionable future planning' },
      { id: 'D', label: 'Occasionally, mixed in with enjoying right now', cluster: 'gentle', summary: 'Present-focused with dreams' },
    ],
    conversationStarter: 'Ask each other one "what if" adventure you would love to try in the next two years.',
  },

  // =========================================================================
  // 3. PERSONALITY (10 questions)
  // =========================================================================
  {
    id: 'ps_01',
    categoryId: 'personality',
    topic: 'Social Battery',
    prompt: 'How do you recharge best after a socially busy week?',
    choices: [
      { id: 'A', label: 'A quiet night at home just the two of us', cluster: 'calm', summary: 'Cozy introvert recharge' },
      { id: 'B', label: 'Solo downtime first, then cozy time together', cluster: 'calm', summary: 'Quiet solo + couple balance' },
      { id: 'C', label: 'Double date or fun night out with favorite friends', cluster: 'energetic', summary: 'Social & lively energy' },
      { id: 'D', label: 'Trying an outdoor activity or exploring somewhere new', cluster: 'energetic', summary: 'Active playful recharge' },
    ],
    conversationStarter: 'Share how you recognize when your social battery is full vs. running low.',
  },
  {
    id: 'ps_02',
    categoryId: 'personality',
    topic: 'Spontaneity vs Planning',
    prompt: 'Which weekend style sounds more like your personality?',
    choices: [
      { id: 'A', label: 'Waking up and deciding on a whim where the day takes us', cluster: 'spontaneous', summary: 'Spontaneous & free-flowing' },
      { id: 'B', label: 'Having one anchor plan and keeping the rest flexible', cluster: 'balanced', summary: 'Flexible anchor planner' },
      { id: 'C', label: 'Mapping out reservations and times ahead so nothing goes wrong', cluster: 'structured', summary: 'Organized & prepared' },
      { id: 'D', label: 'Staying loose unless it is a special trip or celebration', cluster: 'balanced', summary: 'Easygoing everyday pace' },
    ],
    conversationStarter: 'Talk about how your planning styles complement each other on dates and trips.',
  },
  {
    id: 'ps_03',
    categoryId: 'personality',
    topic: 'Handling Change',
    prompt: 'When unexpected plans shift at the last minute, how do you react?',
    choices: [
      { id: 'A', label: 'I pivot easily and treat it like a mini adventure', cluster: 'spontaneous', summary: 'Adaptable & easygoing' },
      { id: 'B', label: 'I feel briefly thrown off, then adjust quickly', cluster: 'balanced', summary: 'Steadies after a moment' },
      { id: 'C', label: 'I like knowing the new backup plan clearly right away', cluster: 'structured', summary: 'Prefers clear backup plans' },
      { id: 'D', label: 'As long as we are together, the plan hardly matters', cluster: 'calm', summary: 'Company over itinerary' },
    ],
    conversationStarter: 'Share one trick that helps you stay calm when travel or weekend plans change unexpectedly.',
  },
  {
    id: 'ps_04',
    categoryId: 'personality',
    topic: 'Sense of Humor',
    prompt: 'What kind of humor makes you laugh until your cheeks hurt?',
    choices: [
      { id: 'A', label: 'Silly inside jokes, goofy voices, and playful teasing', cluster: 'playful', summary: 'Silly & playful banter' },
      { id: 'B', label: 'Quick-witted wordplay and dry sarcasm', cluster: 'clever', summary: 'Dry wit & clever jokes' },
      { id: 'C', label: 'Funny real-life stories and relatable observations', cluster: 'clever', summary: 'Storytelling & observational' },
      { id: 'D', label: 'Wholesome, lighthearted warmth and giggling at small moments', cluster: 'playful', summary: 'Warm lighthearted joy' },
    ],
    conversationStarter: 'Remember a random moment when you both could not stop laughing—what made it so funny?',
  },
  {
    id: 'ps_05',
    categoryId: 'personality',
    topic: 'Curiosity & Learning',
    prompt: 'When you get excited about a new topic or hobby, how do you dive in?',
    choices: [
      { id: 'A', label: 'Jump straight in and learn by experimenting', cluster: 'spontaneous', summary: 'Hands-on experimenter' },
      { id: 'B', label: 'Research deeply until I feel confident about every detail', cluster: 'structured', summary: 'Deep thoughtful researcher' },
      { id: 'C', label: 'Share fun facts with my partner along the way', cluster: 'playful', summary: 'Enthusiastic sharer' },
      { id: 'D', label: 'Take my time and enjoy learning at a relaxed pace', cluster: 'calm', summary: 'Steady unhurried learner' },
    ],
    conversationStarter: 'Tell each other about one recent rabbit hole or hobby you have been curious about.',
  },
  {
    id: 'ps_06',
    categoryId: 'personality',
    topic: 'Decision Mindset',
    prompt: 'When making big personal choices, what guides you most?',
    choices: [
      { id: 'A', label: 'Following my heart and gut instinct', cluster: 'spontaneous', summary: 'Heart & intuition-led' },
      { id: 'B', label: 'Careful logic, pros, and long-term impact', cluster: 'structured', summary: 'Analytical & grounded' },
      { id: 'C', label: 'Blending logic with how it feels emotionally', cluster: 'balanced', summary: 'Balanced head & heart' },
      { id: 'D', label: 'Talking it out with people I trust most', cluster: 'calm', summary: 'Relational & collaborative' },
    ],
    conversationStarter: 'Notice how mixing intuition and logic between two partners can make stronger shared choices.',
  },
  {
    id: 'ps_07',
    categoryId: 'personality',
    topic: 'Optimism & Realism',
    prompt: 'Which phrase best describes your everyday outlook?',
    choices: [
      { id: 'A', label: 'Hopeful optimist — I always look for the silver lining', cluster: 'playful', summary: 'Bright & optimistic' },
      { id: 'B', label: 'Grounded realist — I prepare thoughtfully so things go smoothly', cluster: 'structured', summary: 'Practical & prepared' },
      { id: 'C', label: 'Calm steady presence — I keep things level in ups and downs', cluster: 'calm', summary: 'Calm & grounding' },
      { id: 'D', label: 'Curious dreamer — always imagining fresh possibilities', cluster: 'spontaneous', summary: 'Creative & visionary' },
    ],
    conversationStarter: 'Appreciate how your two outlooks balance each other when facing big goals or challenges.',
  },
  {
    id: 'ps_08',
    categoryId: 'personality',
    topic: 'Creative Expression',
    prompt: 'How does your creative or expressive side show up most?',
    choices: [
      { id: 'A', label: 'Cooking, decorating, or making spaces feel cozy', cluster: 'calm', summary: 'Cozy lifestyle creativity' },
      { id: 'B', label: 'Music, playlists, writing, or photography', cluster: 'playful', summary: 'Artistic & musical expression' },
      { id: 'C', label: 'Planning thoughtful dates, gifts, or surprises', cluster: 'balanced', summary: 'Thoughtful experience design' },
      { id: 'D', label: 'Solving tricky puzzles, organizing, or building practical things', cluster: 'structured', summary: 'Builder & problem-solver' },
    ],
    conversationStarter: 'Plan a small creative mini-project or playlist swap you could make together this weekend.',
  },
  {
    id: 'ps_09',
    categoryId: 'personality',
    topic: 'Pace of Life',
    prompt: 'What pace of daily life makes you feel happiest and most at peace?',
    choices: [
      { id: 'A', label: 'Slow, unhurried mornings and calm intentional evenings', cluster: 'calm', summary: 'Slow intentional rhythm' },
      { id: 'B', label: 'A lively mix of activities, events, and new places', cluster: 'energetic', summary: 'Active vibrant rhythm' },
      { id: 'C', label: 'Productive weekdays balanced with restful weekends', cluster: 'balanced', summary: 'Balanced work-rest rhythm' },
      { id: 'D', label: 'Rhythmic routines that leave room for spontaneous fun', cluster: 'structured', summary: 'Structured yet flexible' },
    ],
    conversationStarter: 'Compare your ideal Saturday morning pace from wake-up to lunch.',
  },
  {
    id: 'ps_10',
    categoryId: 'personality',
    topic: 'Celebration Style',
    prompt: 'When something great happens in your life, how do you celebrate?',
    choices: [
      { id: 'A', label: 'Share it immediately with my partner and celebrate just us two', cluster: 'calm', summary: 'Intimate celebration for two' },
      { id: 'B', label: 'Throw a joyful gathering with friends and family', cluster: 'energetic', summary: 'Big joyful celebration' },
      { id: 'C', label: 'Treat ourselves to a favorite meal or memorable experience', cluster: 'balanced', summary: 'Special treat date' },
      { id: 'D', label: 'Savor it quietly and soak in gratitude', cluster: 'calm', summary: 'Quiet grateful reflection' },
    ],
    conversationStarter: 'Make a tiny toast tonight to something recent you are both proud of.',
  },

  // =========================================================================
  // 4. TRUST AND UNDERSTANDING (10 questions)
  // =========================================================================
  {
    id: 'tu_01',
    categoryId: 'trust_understanding',
    topic: 'Building Deep Trust',
    prompt: 'What builds your trust in a partner most steadily over time?',
    choices: [
      { id: 'A', label: 'Consistent follow-through on promises, even tiny ones', cluster: 'reliability', summary: 'Consistent reliability' },
      { id: 'B', label: 'Complete honesty even when a conversation feels awkward', cluster: 'transparency', summary: 'Candid honesty' },
      { id: 'C', label: 'Knowing they speak warmly and respectfully about me always', cluster: 'loyalty', summary: 'Unwavering loyalty' },
      { id: 'D', label: 'Feeling safe to be imperfect without judgment', cluster: 'safety', summary: 'Non-judgmental acceptance' },
    ],
    conversationStarter: 'Share one thing your partner already does that makes you trust them deeply.',
  },
  {
    id: 'tu_02',
    categoryId: 'trust_understanding',
    topic: 'Privacy & Independence',
    prompt: 'How do you balance closeness with healthy personal independence?',
    choices: [
      { id: 'A', label: 'We share most things openly while keeping solo hobbies', cluster: 'balanced', summary: 'Open sharing + solo hobbies' },
      { id: 'B', label: 'I cherish complete openness and also respect personal space', cluster: 'transparency', summary: 'Transparent yet respectful' },
      { id: 'C', label: 'Having regular solo recharge time makes us even closer', cluster: 'autonomy', summary: 'Healthy solo recharge time' },
      { id: 'D', label: 'I love doing most daily life together as a close team', cluster: 'loyalty', summary: 'Close everyday togetherness' },
    ],
    conversationStarter: 'Talk about how much "me time" vs. "we time" helps both of you thrive.',
  },
  {
    id: 'tu_03',
    categoryId: 'trust_understanding',
    topic: 'Feeling Understood',
    prompt: 'When do you feel most deeply understood by your partner?',
    choices: [
      { id: 'A', label: 'When they remember tiny details I mentioned weeks ago', cluster: 'safety', summary: 'Attentive memory of details' },
      { id: 'B', label: 'When they validate my feelings without trying to fix them fast', cluster: 'safety', summary: 'Patient emotional validation' },
      { id: 'C', label: 'When they read between the lines and ask gentle questions', cluster: 'transparency', summary: 'Curious empathetic questions' },
      { id: 'D', label: 'When they stand firmly beside me as a supportive partner', cluster: 'loyalty', summary: 'Steady supportive partnership' },
    ],
    conversationStarter: 'Tell your partner about a moment recently when you felt truly understood by them.',
  },
  {
    id: 'tu_04',
    categoryId: 'trust_understanding',
    topic: 'Handling Mistakes',
    prompt: 'When either partner slips up or forgets something important, what matters most?',
    choices: [
      { id: 'A', label: 'Owning it sincerely without making excuses', cluster: 'transparency', summary: 'Sincere accountability' },
      { id: 'B', label: 'Extending grace and remembering intentions were good', cluster: 'safety', summary: 'Grace & goodwill' },
      { id: 'C', label: 'Finding a practical way to prevent it next time', cluster: 'reliability', summary: 'Constructive teamwork' },
      { id: 'D', label: 'Reassuring each other that our bond comes before small errors', cluster: 'loyalty', summary: 'Reassuring perspective' },
    ],
    conversationStarter: 'Discuss how you both like to repair small slip-ups quickly and kindly.',
  },
  {
    id: 'tu_05',
    categoryId: 'trust_understanding',
    topic: 'Boundaries & Friends',
    prompt: 'What helps you feel most secure regarding friendships and social circles?',
    choices: [
      { id: 'A', label: 'Introducing friends to each other and keeping life transparent', cluster: 'transparency', summary: 'Included & transparent circles' },
      { id: 'B', label: 'Clear mutual respect and honoring agreed boundaries', cluster: 'reliability', summary: 'Clear respectful boundaries' },
      { id: 'C', label: 'Checking in warmly when out separately', cluster: 'loyalty', summary: 'Thoughtful check-ins' },
      { id: 'D', label: 'Trusting each other’s judgment and giving full freedom', cluster: 'autonomy', summary: 'Confident mutual freedom' },
    ],
    conversationStarter: 'Check in gently on what kind of check-in text feels reassuring when one of you is out with friends.',
  },
  {
    id: 'tu_06',
    categoryId: 'trust_understanding',
    topic: 'Reassurance Needs',
    prompt: 'When insecurity or overthinking pops up, what helps quiet it best?',
    choices: [
      { id: 'A', label: 'Direct, gentle reassurance without impatience', cluster: 'safety', summary: 'Patient verbal reassurance' },
      { id: 'B', label: 'A warm hug and steady eye contact', cluster: 'safety', summary: 'Physical grounding reassurance' },
      { id: 'C', label: 'Talking honestly about the worry so it shrinks in daylight', cluster: 'transparency', summary: 'Open honest dialogue' },
      { id: 'D', label: 'Consistent loving actions that speak clearly over time', cluster: 'reliability', summary: 'Steady reassuring actions' },
    ],
    conversationStarter: 'Remind each other that asking for a little extra reassurance is always safe and welcome.',
  },
  {
    id: 'tu_07',
    categoryId: 'trust_understanding',
    topic: 'Keeping Promises',
    prompt: 'How important are punctual follow-through and keeping small commitments to you?',
    choices: [
      { id: 'A', label: 'Essential — doing what we say builds the whole foundation', cluster: 'reliability', summary: 'High value on follow-through' },
      { id: 'B', label: 'Important, and clear communication if plans ever shift', cluster: 'transparency', summary: 'Reliability + early heads-up' },
      { id: 'C', label: 'Important for big things, relaxed about small everyday timing', cluster: 'balanced', summary: 'Big-picture reliability' },
      { id: 'D', label: 'Flexibility matters most as long as care and respect stay strong', cluster: 'autonomy', summary: 'Flexible with mutual care' },
    ],
    conversationStarter: 'Talk about which commitments matter most to each of you (being on time, chores, date nights, etc.).',
  },
  {
    id: 'tu_08',
    categoryId: 'trust_understanding',
    topic: 'Family & Outside Opinions',
    prompt: 'When family or friends offer unsolicited relationship advice, how should a couple handle it?',
    choices: [
      { id: 'A', label: 'Present a united team and talk privately about what fits us', cluster: 'loyalty', summary: 'United private teamwork' },
      { id: 'B', label: 'Listen politely, then make our own decision together', cluster: 'balanced', summary: 'Polite & independent choice' },
      { id: 'C', label: 'Set warm, clear boundaries around our privacy', cluster: 'reliability', summary: 'Clear protective boundaries' },
      { id: 'D', label: 'Keep private disagreements strictly between the two of us', cluster: 'loyalty', summary: 'Protected couple privacy' },
    ],
    conversationStarter: 'Share how you prefer to protect your relationship privacy while staying close to loved ones.',
  },
  {
    id: 'tu_09',
    categoryId: 'trust_understanding',
    topic: 'Emotional Honesty',
    prompt: 'How easy is it for you to share uncomfortable truths or fears with a partner?',
    choices: [
      { id: 'A', label: 'Very open — I share what is on my heart pretty quickly', cluster: 'transparency', summary: 'Natural openness' },
      { id: 'B', label: 'I open up once I process my thoughts clearly', cluster: 'balanced', summary: 'Reflective openness' },
      { id: 'C', label: 'Easy when my partner asks gentle, patient questions', cluster: 'safety', summary: 'Warmth unlocks openness' },
      { id: 'D', label: 'It takes trust and time, and then I share deeply', cluster: 'safety', summary: 'Deep trust-earned sharing' },
    ],
    conversationStarter: 'Ask each other: "Is there anything small on your mind lately that I can listen to without judging?"',
  },
  {
    id: 'tu_10',
    categoryId: 'trust_understanding',
    topic: 'Mutual Respect',
    prompt: 'What shows deepest respect in everyday partnership for you?',
    choices: [
      { id: 'A', label: 'Never mocking or belittling each other, even in jokes', cluster: 'loyalty', summary: 'Kindness even in humor' },
      { id: 'B', label: 'Truly listening without interrupting or dismissing views', cluster: 'safety', summary: 'Attentive respectful listening' },
      { id: 'C', label: 'Consulting each other before big commitments', cluster: 'reliability', summary: 'Collaborative consideration' },
      { id: 'D', label: 'Cheering on each other’s personal goals and growth', cluster: 'autonomy', summary: 'Support for personal growth' },
    ],
    conversationStarter: 'Share one way your partner makes you feel deeply respected.',
  },

  // =========================================================================
  // 5. FUTURE GOALS (10 questions)
  // =========================================================================
  {
    id: 'fg_01',
    categoryId: 'future_goals',
    topic: 'Where to Live',
    prompt: 'When you picture your ideal home setting a few years from now, what feels most inviting?',
    choices: [
      { id: 'A', label: 'A vibrant, walkable city neighborhood near cafes and energy', cluster: 'urban', summary: 'Vibrant city living' },
      { id: 'B', label: 'A peaceful leafy suburb with a cozy backyard', cluster: 'grounded', summary: 'Quiet cozy neighborhood' },
      { id: 'C', label: 'Close to nature, mountains, or the coast with room to breathe', cluster: 'adventurous', summary: 'Scenic nature-rich setting' },
      { id: 'D', label: 'Flexible — wherever work, community, and our rhythm thrive', cluster: 'adaptable', summary: 'Location-flexible mindset' },
    ],
    conversationStarter: 'Describe the view from the kitchen window of your dream home together.',
  },
  {
    id: 'fg_02',
    categoryId: 'future_goals',
    topic: 'Career & Ambition Balance',
    prompt: 'How do you envision balancing career ambitions with relationship life?',
    choices: [
      { id: 'A', label: 'Push ambitiously for big career milestones while protecting date nights', cluster: 'ambitious', summary: 'Driven with protected couple time' },
      { id: 'B', label: 'Prioritize calm work-life balance and unhurried home evenings', cluster: 'grounded', summary: 'Calm work-life harmony' },
      { id: 'C', label: 'Build flexible or remote freedom so we can travel and adapt', cluster: 'adventurous', summary: 'Flexible freedom-first path' },
      { id: 'D', label: 'Take turns supporting whichever partner is in a busy growth season', cluster: 'adaptable', summary: 'Seasonal mutual support' },
    ],
    conversationStarter: 'Ask each other what "career success" and "life balance" look like five years from now.',
  },
  {
    id: 'fg_03',
    categoryId: 'future_goals',
    topic: 'Travel & Exploration',
    prompt: 'What role does travel play in your long-term dreams together?',
    choices: [
      { id: 'A', label: 'A top priority — exploring new countries and cultures every year', cluster: 'adventurous', summary: 'Passport-filled adventures' },
      { id: 'B', label: 'Meaningful annual getaways mixed with cozy local road trips', cluster: 'adaptable', summary: 'Balanced annual getaways' },
      { id: 'C', label: 'Investing mostly in our dream home with occasional restful trips', cluster: 'grounded', summary: 'Home-centered + restful trips' },
      { id: 'D', label: 'Spontaneous weekend escapes whenever a good chance appears', cluster: 'adventurous', summary: 'Spontaneous weekend trips' },
    ],
    conversationStarter: 'Pick one dream destination you both want to put on your shared bucket list.',
  },
  {
    id: 'fg_04',
    categoryId: 'future_goals',
    topic: 'Financial Vision',
    prompt: 'What financial philosophy feels most aligned with your future goals?',
    choices: [
      { id: 'A', label: 'Save steadily and invest first for strong long-term security', cluster: 'grounded', summary: 'Security & steady saving' },
      { id: 'B', label: 'Balanced saving paired with spending joyfully on shared experiences', cluster: 'adaptable', summary: 'Save + experience balance' },
      { id: 'C', label: 'Build entrepreneurial freedom and multiple creative paths', cluster: 'ambitious', summary: 'Growth & entrepreneurial drive' },
      { id: 'D', label: 'Keep life simple, minimalist, and free from financial stress', cluster: 'grounded', summary: 'Simple low-stress living' },
    ],
    conversationStarter: 'Share one money lesson you learned growing up and one financial dream you want to build together.',
  },
  {
    id: 'fg_05',
    categoryId: 'future_goals',
    topic: 'Home & Family Life',
    prompt: 'When picturing a shared home and household atmosphere, what matters most?',
    choices: [
      { id: 'A', label: 'A warm, bustling home welcoming family, friends, and traditions', cluster: 'grounded', summary: 'Warm hospitable family hub' },
      { id: 'B', label: 'A serene, cozy sanctuary just for us (and maybe pets!)', cluster: 'adaptable', summary: 'Peaceful personal sanctuary' },
      { id: 'C', label: 'A creative space where we host dinners and passions', cluster: 'urban', summary: 'Lively creative home' },
      { id: 'D', label: 'Keeping things open and evolving naturally with each season', cluster: 'adaptable', summary: 'Open evolving vision' },
    ],
    conversationStarter: 'Talk about what traditions from childhood you want to keep—or brand-new ones you want to invent!',
  },
  {
    id: 'fg_06',
    categoryId: 'future_goals',
    topic: 'Personal Growth',
    prompt: 'How do you hope you both grow together over the next five years?',
    choices: [
      { id: 'A', label: 'Learning new skills, hobbies, and adventures side by side', cluster: 'adventurous', summary: 'Shared curiosity & adventures' },
      { id: 'B', label: 'Deepening emotional maturity, patience, and calm communication', cluster: 'grounded', summary: 'Emotional depth & wisdom' },
      { id: 'C', label: 'Reaching bold career, creative, or milestone goals as cheerleaders', cluster: 'ambitious', summary: 'Encouraging bold milestones' },
      { id: 'D', label: 'Becoming even more grounded, peaceful, and present together', cluster: 'grounded', summary: 'Grounded peaceful connection' },
    ],
    conversationStarter: 'Share one personal goal you are excited about this year and how your partner can cheer you on.',
  },
  {
    id: 'fg_07',
    categoryId: 'future_goals',
    topic: 'Milestones & Traditions',
    prompt: 'How do you feel about celebrating relationship milestones and anniversaries?',
    choices: [
      { id: 'A', label: 'Every milestone deserves a special tradition or getaway', cluster: 'adventurous', summary: 'Meaningful milestone rituals' },
      { id: 'B', label: 'Simple heartfelt dinners and letters mean the world', cluster: 'grounded', summary: 'Intimate heartfelt traditions' },
      { id: 'C', label: 'Annual reflection photos and revisiting favorite memories', cluster: 'adaptable', summary: 'Memory & photo rituals' },
      { id: 'D', label: 'Celebrating big milestones while appreciating daily moments most', cluster: 'adaptable', summary: 'Everyday appreciation focus' },
    ],
    conversationStarter: 'Invent one yearly anniversary ritual you would love to keep for the next decade.',
  },
  {
    id: 'fg_08',
    categoryId: 'future_goals',
    topic: 'Community & Roots',
    prompt: 'How closely do you imagine staying connected to extended family and hometown roots?',
    choices: [
      { id: 'A', label: 'Very close — regular family gatherings and nearby roots', cluster: 'grounded', summary: 'Close family & community ties' },
      { id: 'B', label: 'Warm holiday visits while building our own independent base', cluster: 'adaptable', summary: 'Balanced independence & visits' },
      { id: 'C', label: 'Open to relocating anywhere exciting opportunities call us', cluster: 'adventurous', summary: 'Global & mobile spirit' },
      { id: 'D', label: 'Creating a chosen circle of close friends wherever we settle', cluster: 'urban', summary: 'Chosen close community' },
    ],
    conversationStarter: 'Discuss how you envision splitting holidays and special visits between families.',
  },
  {
    id: 'fg_09',
    categoryId: 'future_goals',
    topic: 'Giving Back',
    prompt: 'What kind of positive impact or legacy feels meaningful to you as a couple?',
    choices: [
      { id: 'A', label: 'Generosity, kindness, and being a welcoming harbor for people we love', cluster: 'grounded', summary: 'Warm hospitality & kindness' },
      { id: 'B', label: 'Volunteering, mentoring, or supporting causes we care about', cluster: 'ambitious', summary: 'Active community impact' },
      { id: 'C', label: 'Living gently, mindfully, and caring for our environment', cluster: 'adaptable', summary: 'Mindful sustainable living' },
      { id: 'D', label: 'Building a joyful, supportive love story that inspires those around us', cluster: 'grounded', summary: 'Leading by loving example' },
    ],
    conversationStarter: 'Share one cause or act of kindness you would enjoy doing together sometime.',
  },
  {
    id: 'fg_10',
    categoryId: 'future_goals',
    topic: 'Ten-Year Vision',
    prompt: 'In ten years, what single quality do you hope defines your relationship most?',
    choices: [
      { id: 'A', label: 'Still laughing like best friends every single week', cluster: 'adventurous', summary: 'Best-friend joy & playfulness' },
      { id: 'B', label: 'Unshakable calm, safety, and deep mutual trust', cluster: 'grounded', summary: 'Deep unshakable safety' },
      { id: 'C', label: 'Still curious, growing, and dreaming up adventures together', cluster: 'ambitious', summary: 'Shared growth & adventure' },
      { id: 'D', label: 'Tender everyday affection that never fades into routine', cluster: 'adaptable', summary: 'Enduring everyday tenderness' },
    ],
    conversationStarter: 'Take a moment to tell your partner what you look forward to most about growing older together.',
  },

  // =========================================================================
  // 6. LIFESTYLE (10 questions)
  // =========================================================================
  {
    id: 'ls_01',
    categoryId: 'lifestyle',
    topic: 'Sleep Rhythm',
    prompt: 'What does your natural daily clock look like?',
    choices: [
      { id: 'A', label: 'Early bird — love bright mornings and cozy early bedtimes', cluster: 'early', summary: 'Morning person' },
      { id: 'B', label: 'Night owl — come alive late in the evening', cluster: 'late', summary: 'Night owl rhythm' },
      { id: 'C', label: 'Balanced — steady bedtime, gentle morning start', cluster: 'balanced', summary: 'Balanced steady clock' },
      { id: 'D', label: 'Shifts depending on weekends or creative mood', cluster: 'flexible', summary: 'Flexible sleep rhythm' },
    ],
    conversationStarter: 'If one of you wakes up earlier or stays up later, share how you can keep cozy overlap time.',
  },
  {
    id: 'ls_02',
    categoryId: 'lifestyle',
    topic: 'Home Tidiness',
    prompt: 'How do you feel about tidiness and organization at home?',
    choices: [
      { id: 'A', label: 'Everything in its place — a tidy space calms my mind', cluster: 'structured', summary: 'Neat & organized space' },
      { id: 'B', label: 'Clean shared areas, relaxed about cozy lived-in corners', cluster: 'balanced', summary: 'Tidy essentials, lived-in feel' },
      { id: 'C', label: 'Do a quick reset every evening so mornings feel fresh', cluster: 'structured', summary: 'Daily evening reset' },
      { id: 'D', label: 'Very relaxed — comfort matters more than spotless counters', cluster: 'flexible', summary: 'Relaxed comfort-first home' },
    ],
    conversationStarter: 'Agree on one "must-keep-tidy" zone at home (like the kitchen sink or bed) so you both feel at ease.',
  },
  {
    id: 'ls_03',
    categoryId: 'lifestyle',
    topic: 'Food & Cooking',
    prompt: 'How do you enjoy meals on an ordinary weeknight?',
    choices: [
      { id: 'A', label: 'Cooking healthy, fresh recipes together at home', cluster: 'balanced', summary: 'Home-cooked meals together' },
      { id: 'B', label: 'Quick simple meals on weekdays, fun food adventures on weekends', cluster: 'flexible', summary: 'Simple weekdays, foodie weekends' },
      { id: 'C', label: 'Exploring takeout, cozy cafes, and new restaurants often', cluster: 'late', summary: 'Takeout & dining explorers' },
      { id: 'D', label: 'Meal-prepping ahead so weeknights feel effortless', cluster: 'structured', summary: 'Prepared & streamlined meals' },
    ],
    conversationStarter: 'Pick one new recipe you would both love to cook together this month.',
  },
  {
    id: 'ls_04',
    categoryId: 'lifestyle',
    topic: 'Spending Habits',
    prompt: 'When it comes to everyday purchases and treats, what is your instinct?',
    choices: [
      { id: 'A', label: 'Very mindful — I love comparing value and saving extras', cluster: 'structured', summary: 'Careful mindful spender' },
      { id: 'B', label: 'Budget the essentials, then enjoy guilt-free small treats', cluster: 'balanced', summary: 'Structured budget + treats' },
      { id: 'C', label: 'Happy to splurge on memories, travel, or great food', cluster: 'flexible', summary: 'Experience-first spender' },
      { id: 'D', label: 'Minimalist — I buy few things, mostly high-quality staples', cluster: 'early', summary: 'Quality minimalist' },
    ],
    conversationStarter: 'Share one small treat you never regret spending on and one thing you happily save on.',
  },
  {
    id: 'ls_05',
    categoryId: 'lifestyle',
    topic: 'Wellness & Fitness',
    prompt: 'How do movement and wellness fit into your weekly routine?',
    choices: [
      { id: 'A', label: 'Regular workouts or sports several times a week', cluster: 'early', summary: 'Consistent fitness routine' },
      { id: 'B', label: 'Long scenic walks, stretching, and staying gently active', cluster: 'balanced', summary: 'Gentle daily movement' },
      { id: 'C', label: 'Fun active dates like hiking, biking, or swimming together', cluster: 'flexible', summary: 'Active shared adventures' },
      { id: 'D', label: 'Rest and mental wellness come first, with light movement', cluster: 'late', summary: 'Rest-focused gentle wellness' },
    ],
    conversationStarter: 'Suggest a fun active way to spend 45 minutes together outdoors this week.',
  },
  {
    id: 'ls_06',
    categoryId: 'lifestyle',
    topic: 'Screen Time & Tech',
    prompt: 'How do you prefer handling phones and screens during couple time?',
    choices: [
      { id: 'A', label: 'Phones face-down or in another room during meals and dates', cluster: 'balanced', summary: 'Screen-free quality meals' },
      { id: 'B', label: 'Cozy side-by-side scrolling is fine on lazy nights, off on dates', cluster: 'flexible', summary: 'Relaxed nights, focused dates' },
      { id: 'C', label: 'Watching movies or sharing funny videos together counts as bonding', cluster: 'late', summary: 'Shared media & laughs' },
      { id: 'D', label: 'Dedicated tech-free hour every evening before sleep', cluster: 'structured', summary: 'Tech-free wind-down hour' },
    ],
    conversationStarter: 'Choose one daily moment (like dinner or the first 20 minutes after waking) to keep phone-free.',
  },
  {
    id: 'ls_07',
    categoryId: 'lifestyle',
    topic: 'Weekend Morning Ritual',
    prompt: 'What does your dream Sunday morning look like?',
    choices: [
      { id: 'A', label: 'Coffee or tea in bed, slow playlist, and zero alarm', cluster: 'balanced', summary: 'Slow cozy morning in bed' },
      { id: 'B', label: 'Heading out early to a farmers market, bakery, or park walk', cluster: 'early', summary: 'Fresh morning outing' },
      { id: 'C', label: 'Cooking a big brunch together with pancakes and fruit', cluster: 'flexible', summary: 'Big homemade brunch' },
      { id: 'D', label: 'Sleeping in late and easing slowly into the afternoon', cluster: 'late', summary: 'Restful late morning' },
    ],
    conversationStarter: 'Combine one element from each of your answers for your next Sunday morning!',
  },
  {
    id: 'ls_08',
    categoryId: 'lifestyle',
    topic: 'Hosting & Guests',
    prompt: 'How do you feel about hosting friends or family at your place?',
    choices: [
      { id: 'A', label: 'Love hosting cozy dinners and game nights regularly', cluster: 'flexible', summary: 'Warm regular host' },
      { id: 'B', label: 'Happy to host occasionally with good advance notice', cluster: 'balanced', summary: 'Planned occasional hosting' },
      { id: 'C', label: 'Prefer meeting friends out at cafes or parks and keeping home quiet', cluster: 'structured', summary: 'Home stays a quiet oasis' },
      { id: 'D', label: 'Spontaneous drop-ins with close loved ones feel welcoming', cluster: 'early', summary: 'Open-door warmth' },
    ],
    conversationStarter: 'Align on how much advance notice helps you both feel excited rather than stressed before guests visit.',
  },
  {
    id: 'ls_09',
    categoryId: 'lifestyle',
    topic: 'Home Ambiance',
    prompt: 'What sensory vibe makes a home feel instantly relaxing to you?',
    choices: [
      { id: 'A', label: 'Warm lamps, soft blankets, candles, and lo-fi or acoustic music', cluster: 'balanced', summary: 'Warm candlelit sanctuary' },
      { id: 'B', label: 'Bright natural sunlight, fresh air, and plenty of plants', cluster: 'early', summary: 'Sunlit natural freshness' },
      { id: 'C', label: 'Clean minimalist surfaces and quiet uncluttered calm', cluster: 'structured', summary: 'Crisp minimalist calm' },
      { id: 'D', label: 'Lively atmosphere with favorite shows, snacks, and playful energy', cluster: 'late', summary: 'Lively cozy hangout' },
    ],
    conversationStarter: 'Pick one small touch (a lamp, candle, plant, or playlist) to upgrade your favorite hangout spot.',
  },
  {
    id: 'ls_10',
    categoryId: 'lifestyle',
    topic: 'Chores & Teamwork',
    prompt: 'How do shared household chores run smoothest for you?',
    choices: [
      { id: 'A', label: 'Clear ownership of specific tasks we each prefer', cluster: 'structured', summary: 'Clear divided ownership' },
      { id: 'B', label: 'Tackle everything together in 20 minutes with upbeat music', cluster: 'flexible', summary: 'Team clean-up sprints' },
      { id: 'C', label: 'Trade off naturally based on who has more energy that day', cluster: 'balanced', summary: 'Fluid energy-based teamwork' },
      { id: 'D', label: 'Weekly checklist so nothing gets forgotten', cluster: 'structured', summary: 'Simple weekly routine' },
    ],
    conversationStarter: 'Name one chore you secretly do not mind doing—and one you would love to trade!',
  },

  // =========================================================================
  // 7. EMOTIONAL CONNECTION (10 questions)
  // =========================================================================
  {
    id: 'ec_01',
    categoryId: 'emotional_connection',
    topic: 'Vulnerability',
    prompt: 'When you feel overwhelmed or tearful, how do you usually respond around your partner?',
    choices: [
      { id: 'A', label: 'I lean right in and let them hold me while I share', cluster: 'open', summary: 'Lean-in closeness' },
      { id: 'B', label: 'I need a quiet breath first, then I open up honestly', cluster: 'gentle', summary: 'Gentle pause then share' },
      { id: 'C', label: 'I open up best when they sit close and ask softly', cluster: 'open', summary: 'Warm invitation unlocks sharing' },
      { id: 'D', label: 'I tend to process quietly inside before talking it through', cluster: 'reflective', summary: 'Internal processor first' },
    ],
    conversationStarter: 'Share what your partner can do in vulnerable moments that helps you feel safest.',
  },
  {
    id: 'ec_02',
    categoryId: 'emotional_connection',
    topic: 'Deep Conversations',
    prompt: 'What topic brings you closest emotionally to your partner?',
    choices: [
      { id: 'A', label: 'Childhood memories and stories that shaped who we are', cluster: 'reflective', summary: 'Origins & life stories' },
      { id: 'B', label: 'Hopes, fears, and what gives life meaning to us', cluster: 'open', summary: 'Meaning & inner hopes' },
      { id: 'C', label: 'Moments of gratitude and appreciating how far we have come', cluster: 'open', summary: 'Gratitude & shared growth' },
      { id: 'D', label: 'Checking in on how our hearts are actually doing this week', cluster: 'gentle', summary: 'Present emotional check-ins' },
    ],
    conversationStarter: 'Ask each other one question tonight about a childhood memory that still makes you smile.',
  },
  {
    id: 'ec_03',
    categoryId: 'emotional_connection',
    topic: 'Empathy & Mood Sync',
    prompt: 'When your partner is in a low mood, what happens inside you?',
    choices: [
      { id: 'A', label: 'I feel it deeply too and immediately want to comfort them', cluster: 'open', summary: 'Deep empathic attunement' },
      { id: 'B', label: 'I try to stay steady and calming so they have an anchor', cluster: 'gentle', summary: 'Steady grounding support' },
      { id: 'C', label: 'I check what they need—space, distraction, or a listening ear', cluster: 'reflective', summary: 'Adaptive thoughtful care' },
      { id: 'D', label: 'I do something comforting right away like tea or a gentle hug', cluster: 'gentle', summary: 'Warm nurturing gestures' },
    ],
    conversationStarter: 'Discuss how to support each other’s moods without accidentally absorbing stress.',
  },
  {
    id: 'ec_04',
    categoryId: 'emotional_connection',
    topic: 'Attachment & Closeness',
    prompt: 'What makes a relationship feel emotionally rich and secure to you?',
    choices: [
      { id: 'A', label: 'Frequent warmth, affection, and staying closely tuned in', cluster: 'open', summary: 'Consistent warm closeness' },
      { id: 'B', label: 'A calm rhythm of togetherness and respectful space', cluster: 'gentle', summary: 'Balanced security & freedom' },
      { id: 'C', label: 'Knowing we can talk about anything without shutting down', cluster: 'reflective', summary: 'Open emotional dialogue' },
      { id: 'D', label: 'Small daily moments of eye contact, laughter, and care', cluster: 'open', summary: 'Micro-moments of connection' },
    ],
    conversationStarter: 'Notice one micro-moment from today where you felt especially connected to your partner.',
  },
  {
    id: 'ec_05',
    categoryId: 'emotional_connection',
    topic: 'Celebrating Partner’s Wins',
    prompt: 'How do you feel and react when your partner achieves something exciting?',
    choices: [
      { id: 'A', label: 'Bursting with pride — I want to shout it from the rooftops', cluster: 'open', summary: 'Enthusiastic cheerleader' },
      { id: 'B', label: 'Plan a thoughtful mini celebration or treat for them', cluster: 'gentle', summary: 'Celebratory gesture planner' },
      { id: 'C', label: 'Tell them deeply how much I admire their hard work', cluster: 'open', summary: 'Heartfelt admiration' },
      { id: 'D', label: 'Ask all about the moment so they can relive the joy', cluster: 'reflective', summary: 'Curious joy-sharing' },
    ],
    conversationStarter: 'Tell your partner one quality you genuinely admire about how they pursue their goals.',
  },
  {
    id: 'ec_06',
    categoryId: 'emotional_connection',
    topic: 'Quiet Togetherness',
    prompt: 'How do you feel about sitting together silently doing separate things?',
    choices: [
      { id: 'A', label: 'I love it — parallel quiet time feels deeply peaceful', cluster: 'gentle', summary: 'Peaceful parallel closeness' },
      { id: 'B', label: 'Cozy as long as we touch feet or hug now and then', cluster: 'open', summary: 'Quiet closeness with touch' },
      { id: 'C', label: 'Great after we have caught up and talked for a bit', cluster: 'reflective', summary: 'Chat first, then cozy quiet' },
      { id: 'D', label: 'I usually prefer doing an activity or talking together', cluster: 'open', summary: 'Active interactive connection' },
    ],
    conversationStarter: 'Share whether silent companionship feels restful or if you prefer active engagement.',
  },
  {
    id: 'ec_07',
    categoryId: 'emotional_connection',
    topic: 'Nostalgia & Memories',
    prompt: 'How meaningful is revisiting shared photos, trips, and memories to you?',
    choices: [
      { id: 'A', label: 'Super meaningful — I love scrolling old photos and reminiscing', cluster: 'open', summary: 'Sentimental memory keeper' },
      { id: 'B', label: 'Fun on anniversaries and special evenings together', cluster: 'gentle', summary: 'Occasional milestone nostalgia' },
      { id: 'C', label: 'I love keeping notes, keepsakes, and saving moments privately', cluster: 'reflective', summary: 'Thoughtful keepsake saver' },
      { id: 'D', label: 'I focus more on creating fresh memories ahead than looking back', cluster: 'gentle', summary: 'Forward-looking memory maker' },
    ],
    conversationStarter: 'Pull up one favorite photo of you two and share what you remember feeling that day.',
  },
  {
    id: 'ec_08',
    categoryId: 'emotional_connection',
    topic: 'Emotional Safety',
    prompt: 'What helps you open up most freely about deeper fears or worries?',
    choices: [
      { id: 'A', label: 'Knowing my partner will listen without rushing or judging', cluster: 'open', summary: 'Patient non-judgmental ear' },
      { id: 'B', label: 'Gentle reassurance that nothing I say pushes them away', cluster: 'gentle', summary: 'Unconditional reassurance' },
      { id: 'C', label: 'Being in a quiet, unrushed setting late in the evening', cluster: 'reflective', summary: 'Unhurried quiet setting' },
      { id: 'D', label: 'Hearing my partner share honestly first so it feels mutual', cluster: 'reflective', summary: 'Mutual vulnerability' },
    ],
    conversationStarter: 'Share one thing that makes it feel instantly safer to speak openly.',
  },
  {
    id: 'ec_09',
    categoryId: 'emotional_connection',
    topic: 'Gratitude Habits',
    prompt: 'How do you like expressing and hearing gratitude in your relationship?',
    choices: [
      { id: 'A', label: 'Saying "thank you" often even for everyday routines', cluster: 'open', summary: 'Frequent daily gratitude' },
      { id: 'B', label: 'Sharing one thing we appreciated at the end of the day', cluster: 'reflective', summary: 'Evening gratitude ritual' },
      { id: 'C', label: 'Leaving surprise love notes or thoughtful little gestures', cluster: 'gentle', summary: 'Surprise appreciation notes' },
      { id: 'D', label: 'Returning kindness through warm support and presence', cluster: 'gentle', summary: 'Action-shown appreciation' },
    ],
    conversationStarter: 'Right now, tell your partner one specific thing they did this week that you are thankful for.',
  },
  {
    id: 'ec_10',
    categoryId: 'emotional_connection',
    topic: 'Romantic Spark',
    prompt: 'What keeps the romantic spark glowing strongest for you over time?',
    choices: [
      { id: 'A', label: 'Playful flirting, compliments, and never stopping dating each other', cluster: 'open', summary: 'Playful ongoing romance' },
      { id: 'B', label: 'Deep emotional intimacy and honest late-night talks', cluster: 'reflective', summary: 'Deep soul-level talks' },
      { id: 'C', label: 'Shared adventures and trying brand-new experiences together', cluster: 'open', summary: 'Novelty & shared adventures' },
      { id: 'D', label: 'Consistent tenderness, eye contact, and gentle daily touch', cluster: 'gentle', summary: 'Tender everyday warmth' },
    ],
    conversationStarter: 'Plan your next "keep dating each other" moment—even a 30-minute coffee or sunset walk counts!',
  },

  // =========================================================================
  // 8. FUN AND INTERESTS (10 questions)
  // =========================================================================
  {
    id: 'fi_01',
    categoryId: 'fun_interests',
    topic: 'Ideal Date Night',
    prompt: 'If tonight were a surprise date night, which pick would excite you most?',
    choices: [
      { id: 'A', label: 'Cozy candlelit dinner and stargazing or a night walk', cluster: 'cozy', summary: 'Romantic candlelit evening' },
      { id: 'B', label: 'Live music, comedy show, arcade, or street food crawl', cluster: 'lively', summary: 'Lively city night out' },
      { id: 'C', label: 'Movie marathon at home with homemade snacks and blankets', cluster: 'cozy', summary: 'Cozy blanket fort night' },
      { id: 'D', label: 'Sunset hike, scenic drive, or trying an adventurous activity', cluster: 'outdoor', summary: 'Outdoor scenic adventure' },
    ],
    conversationStarter: 'Take turns planning a date inspired by each of your picks over the next two weeks!',
  },
  {
    id: 'fi_02',
    categoryId: 'fun_interests',
    topic: 'Movies & Shows',
    prompt: 'What do you both love watching when curling up on the couch?',
    choices: [
      { id: 'A', label: 'Feel-good comedies, rom-coms, or lighthearted comfort shows', cluster: 'cozy', summary: 'Warm comedies & comfort TV' },
      { id: 'B', label: 'Gripping thrillers, mysteries, or plot-twist dramas', cluster: 'creative', summary: 'Thrillers & mysteries' },
      { id: 'C', label: 'Epic sci-fi, fantasy worlds, or action blockbusters', cluster: 'lively', summary: 'Sci-fi, fantasy & action' },
      { id: 'D', label: 'Fascinating documentaries, travel series, or cooking shows', cluster: 'creative', summary: 'Docs, travel & food shows' },
    ],
    conversationStarter: 'Add one movie or series from your partner’s favorite genre to your shared watchlist.',
  },
  {
    id: 'fi_03',
    categoryId: 'fun_interests',
    topic: 'Music & Vibes',
    prompt: 'On a long road trip together, what soundtrack takes over the speakers?',
    choices: [
      { id: 'A', label: 'Sing-along pop, throwbacks, and upbeat feel-good hits', cluster: 'lively', summary: 'Sing-along feel-good hits' },
      { id: 'B', label: 'Smooth R&B, soul, acoustic, or dreamy indie playlists', cluster: 'cozy', summary: 'Smooth soulful & indie vibes' },
      { id: 'C', label: 'A mix of podcasts, trivia games, and good conversation', cluster: 'creative', summary: 'Podcasts & road-trip talk' },
      { id: 'D', label: 'Taking turns playing DJ so we discover each other’s favorites', cluster: 'creative', summary: 'Shared DJ playlist swap' },
    ],
    conversationStarter: 'Build a shared 10-song "Us" playlist—5 songs chosen by each of you.',
  },
  {
    id: 'fi_04',
    categoryId: 'fun_interests',
    topic: 'Outdoors vs Indoors',
    prompt: 'On a sunny Saturday afternoon, where would we most likely find you?',
    choices: [
      { id: 'A', label: 'On a trail, beach, bike path, or botanical garden', cluster: 'outdoor', summary: 'Out in sunshine & nature' },
      { id: 'B', label: 'Browsing bookstores, cafes, museums, or local markets', cluster: 'creative', summary: 'Cafes, books & local strolls' },
      { id: 'C', label: 'Chilling at home with games, music, or baking something sweet', cluster: 'cozy', summary: 'Cozy indoor hobbies' },
      { id: 'D', label: 'Trying a fun sport, bowling, or lively outdoor festival', cluster: 'lively', summary: 'Playful outings & events' },
    ],
    conversationStarter: 'Blend both your weekend favorites into one easy Saturday outing!',
  },
  {
    id: 'fi_05',
    categoryId: 'fun_interests',
    topic: 'Playful Games',
    prompt: 'What kind of games or friendly competition do you enjoy most as a couple?',
    choices: [
      { id: 'A', label: 'Card games, trivia, and playful couple Q&As', cluster: 'creative', summary: 'Trivia, cards & couple Q&As' },
      { id: 'B', label: 'Co-op video games or team-based board games', cluster: 'cozy', summary: 'Co-op & team games' },
      { id: 'C', label: 'Active games like mini-golf, bowling, or table tennis', cluster: 'lively', summary: 'Friendly active games' },
      { id: 'D', label: 'Silly charades, Truth or Dare, and spontaneous dares', cluster: 'lively', summary: 'Playful party & dare games' },
    ],
    conversationStarter: 'Jump into a quick game room in FALEX right after this test to test your playful streak!',
  },
  {
    id: 'fi_06',
    categoryId: 'fun_interests',
    topic: 'Food Adventures',
    prompt: 'When picking a spot to eat out, what is your favorite kind of food vibe?',
    choices: [
      { id: 'A', label: 'Cozy neighborhood cafe or comfort food spot', cluster: 'cozy', summary: 'Cozy comfort spots' },
      { id: 'B', label: 'Trying brand-new international cuisines and tasting menus', cluster: 'creative', summary: 'Curious foodie explorer' },
      { id: 'C', label: 'Lively street food markets, tacos, or casual dessert runs', cluster: 'lively', summary: 'Street food & dessert runs' },
      { id: 'D', label: 'Scenic outdoor patio or picnic with fresh favorites', cluster: 'outdoor', summary: 'Outdoor dining & picnics' },
    ],
    conversationStarter: 'Pick one food spot neither of you has tried yet for your next outing.',
  },
  {
    id: 'fi_07',
    categoryId: 'fun_interests',
    topic: 'Shared Hobbies',
    prompt: 'Which new couple hobby sounds most fun to learn together?',
    choices: [
      { id: 'A', label: 'Baking, pasta-making, or mastering signature cocktails/mocktails', cluster: 'cozy', summary: 'Culinary creation together' },
      { id: 'B', label: 'Photography, journaling memories, or painting side by side', cluster: 'creative', summary: 'Creative arts & memories' },
      { id: 'C', label: 'Dancing classes, roller skating, or tennis', cluster: 'lively', summary: 'Fun movement & dance' },
      { id: 'D', label: 'Camping, kayaking, or gardening together', cluster: 'outdoor', summary: 'Outdoor nature hobbies' },
    ],
    conversationStarter: 'Choose one mini-hobby from this list to try together for a single afternoon.',
  },
  {
    id: 'fi_08',
    categoryId: 'fun_interests',
    topic: 'Vacation Style',
    prompt: 'What is your ideal balance on a 5-day vacation together?',
    choices: [
      { id: 'A', label: 'Slow mornings, beach or cabin lounging, and zero alarms', cluster: 'cozy', summary: 'Restful slow getaway' },
      { id: 'B', label: 'Exploring landmarks, cafes, museums, and hidden alleys', cluster: 'creative', summary: 'Cultural city exploring' },
      { id: 'C', label: 'Outdoor excursions, scenic hikes, and nature views', cluster: 'outdoor', summary: 'Nature & adventure trip' },
      { id: 'D', label: 'Half adventure sightseeing, half relaxing with no schedule', cluster: 'lively', summary: '50/50 adventure & chill' },
    ],
    conversationStarter: 'Compare how you like pacing vacations so every trip feels refreshing for both of you.',
  },
  {
    id: 'fi_09',
    categoryId: 'fun_interests',
    topic: 'Creative Fun',
    prompt: 'On a rainy afternoon indoors, what sounds like the best way to pass the time?',
    choices: [
      { id: 'A', label: 'Warm drinks, cozy blankets, and reading or listening to rain', cluster: 'cozy', summary: 'Cozy rainy-day calm' },
      { id: 'B', label: 'Cooking comfort food or baking cookies from scratch', cluster: 'cozy', summary: 'Warm kitchen baking' },
      { id: 'C', label: 'Playing board games, puzzles, or couple quiz games', cluster: 'creative', summary: 'Games & puzzles indoors' },
      { id: 'D', label: 'Making silly videos, dancing in the kitchen, or karaoke', cluster: 'lively', summary: 'Playful kitchen karaoke' },
    ],
    conversationStarter: 'Save your favorite rainy-day idea for the next stormy afternoon.',
  },
  {
    id: 'fi_10',
    categoryId: 'fun_interests',
    topic: 'Spontaneous Micro-Dates',
    prompt: 'If you suddenly had 2 free hours together this evening, what sounds best?',
    choices: [
      { id: 'A', label: 'Grabbing ice cream or coffee and driving to watch the sunset', cluster: 'outdoor', summary: 'Sunset treat drive' },
      { id: 'B', label: 'Snuggling on the sofa catching up and laughing', cluster: 'cozy', summary: 'Cozy sofa catch-up' },
      { id: 'C', label: 'Popping into a bookstore, gallery, or dessert bakery', cluster: 'creative', summary: 'Spontaneous neighborhood stroll' },
      { id: 'D', label: 'Challenging each other at mini-games or late-night bowling', cluster: 'lively', summary: 'Playful mini-date game' },
    ],
    conversationStarter: 'Pick one 2-hour micro-date you can actually do together this week!',
  },
];

export const QUESTIONS_BY_CATEGORY: Record<string, CompatibilityQuestion[]> = COMPATIBILITY_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = COMPATIBILITY_QUESTIONS.filter((q) => q.categoryId === cat.id);
    return acc;
  },
  {} as Record<string, CompatibilityQuestion[]>
);

export const QUESTION_BY_ID: Record<string, CompatibilityQuestion> = COMPATIBILITY_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<string, CompatibilityQuestion>
);

export function getDailyCompatibilityQuestion(dateKey: string): CompatibilityQuestion {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return COMPATIBILITY_QUESTIONS[hash % COMPATIBILITY_QUESTIONS.length];
}

export function getCompatibilityCategoryMeta(categoryId: string): CompatibilityCategoryMeta {
  return (
    COMPATIBILITY_CATEGORIES.find((c) => c.id === categoryId) || COMPATIBILITY_CATEGORIES[0]
  );
}

/**
 * Transparent Answer-Comparison Rules:
 * - Exact same answer: 100 pts (Shared Interest / Exact Match)
 * - Same alignment cluster: 70 pts (Similar Preference)
 * - Different cluster: 35 pts (Complementary Perspective — opportunity to understand each other)
 */
export function computeCompatibilityReport(
  myAnswers: Record<string, 'A' | 'B' | 'C' | 'D'>,
  partnerAnswers: Record<string, 'A' | 'B' | 'C' | 'D'>,
  myName: string,
  partnerName: string
): CompatibilityComparisonReport {
  const sharedInterests: CompatibilityComparisonItem[] = [];
  const similarPreferences: CompatibilityComparisonItem[] = [];
  const differencesAndTopics: CompatibilityComparisonItem[] = [];
  const categoryScores: CompatibilityCategoryScore[] = [];

  for (const category of COMPATIBILITY_CATEGORIES) {
    const questions = QUESTIONS_BY_CATEGORY[category.id] || [];
    let totalPoints = 0;
    let answeredCount = 0;
    let exactMatches = 0;
    let closeMatches = 0;
    let differences = 0;

    for (const q of questions) {
      const myId = myAnswers[q.id];
      const partnerId = partnerAnswers[q.id];
      if (!myId || !partnerId) continue;

      const myChoice = q.choices.find((c) => c.id === myId) || q.choices[0];
      const partnerChoice = q.choices.find((c) => c.id === partnerId) || q.choices[0];

      let matchTier: 'exact' | 'similar' | 'different';
      let points: number;

      if (myChoice.id === partnerChoice.id) {
        matchTier = 'exact';
        points = 100;
        exactMatches += 1;
      } else if (myChoice.cluster === partnerChoice.cluster) {
        matchTier = 'similar';
        points = 70;
        closeMatches += 1;
      } else {
        matchTier = 'different';
        points = 35;
        differences += 1;
      }

      totalPoints += points;
      answeredCount += 1;

      const item: CompatibilityComparisonItem = {
        question: q,
        myChoice,
        partnerChoice,
        matchTier,
        points,
      };

      if (matchTier === 'exact') {
        sharedInterests.push(item);
      } else if (matchTier === 'similar') {
        similarPreferences.push(item);
      } else {
        differencesAndTopics.push(item);
      }
    }

    const score = answeredCount > 0 ? Math.round(totalPoints / answeredCount) : 0;
    const highlight =
      exactMatches >= 6
        ? 'Strong natural harmony in this area'
        : exactMatches + closeMatches >= 6
          ? 'Aligned rhythm with complementary nuances'
          : 'Rich mix of unique perspectives to explore together';

    categoryScores.push({
      categoryId: category.id,
      title: category.title,
      shortTitle: category.shortTitle,
      score,
      exactMatches,
      similarPreferences: closeMatches,
      differences,
      highlight,
    });
  }

  const overallScore =
    categoryScores.length > 0
      ? Math.round(categoryScores.reduce((sum, c) => sum + c.score, 0) / categoryScores.length)
      : 0;

  const sortedByTop = [...categoryScores].sort((a, b) => b.score - a.score);
  const strongest = sortedByTop[0];
  const curious = sortedByTop[sortedByTop.length - 1];

  const myFirst = myName.split(' ')[0] || 'You';
  const partnerFirst = partnerName.split(' ')[0] || 'Your partner';

  const summaryHeadline =
    overallScore >= 82
      ? 'Deeply Harmonized Rhythm'
      : overallScore >= 68
        ? 'Warm Balance of Match & Contrast'
        : 'Vibrant Complementary Duo';

  const summaryReflection = strongest && curious
    ? `${myFirst} and ${partnerFirst} share strong resonance in ${strongest.title} (${strongest.score}%), while ${curious.title} (${curious.score}%) offers fresh, meaningful perspectives to explore side by side.`
    : `${myFirst} and ${partnerFirst} each bring thoughtful perspectives to celebrate and talk through together.`;

  // Build personalized conversation suggestions prioritizing differences first, then similar styles
  const suggestionSource = [
    ...differencesAndTopics.slice(0, 6),
    ...similarPreferences.slice(0, 4),
    ...sharedInterests.slice(0, 2),
  ].slice(0, 8);

  const conversationSuggestions = suggestionSource.map((item) => {
    const meta = getCompatibilityCategoryMeta(item.question.categoryId);
    const customLine =
      item.matchTier === 'different'
        ? `${myFirst} leans toward "${item.myChoice.summary}" while ${partnerFirst} leans toward "${item.partnerChoice.summary}." ${item.question.conversationStarter}`
        : item.matchTier === 'similar'
          ? `You share a closely aligned approach (${item.myChoice.summary} & ${item.partnerChoice.summary}). ${item.question.conversationStarter}`
          : `You both chose "${item.myChoice.summary}"! Celebrate how naturally this clicks and ask: "${item.question.conversationStarter}"`;

    return {
      id: item.question.id,
      categoryTitle: meta.title,
      topic: item.question.topic,
      suggestion: customLine,
      myLabel: item.myChoice.label,
      partnerLabel: item.partnerChoice.label,
    };
  });

  return {
    overallScore,
    categoryScores,
    sharedInterests,
    similarPreferences,
    differencesAndTopics,
    conversationSuggestions,
    summaryHeadline,
    summaryReflection,
  };
}
