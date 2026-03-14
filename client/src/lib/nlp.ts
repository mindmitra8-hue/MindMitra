// ═══════════════════════════════════════════════════════════════════
// Mind Mitra — Advanced NLP Analysis Engine (Rule-Based)
// Offline, zero-dependency, instant analysis with contextual responses
// ═══════════════════════════════════════════════════════════════════

// ─── Emotion Keywords (expanded) ────────────────────────────────
const emotionKeywords: { [key: string]: string[] } = {
    joy: [
        'happy', 'joyful', 'excited', 'delighted', 'wonderful', 'amazing', 'great',
        'fantastic', 'love', 'thankful', 'grateful', 'blessed', 'hopeful', 'optimistic',
        'cheerful', 'elated', 'proud', 'ecstatic', 'content', 'pleased', 'thrilled',
        'overjoyed', 'blissful', 'euphoric', 'radiant', 'vibrant', 'alive', 'energized',
        'pumped', 'stoked', 'awesome', 'brilliant', 'magnificent', 'glorious', 'beautiful',
        'good day', 'best day', 'feel good', 'feeling good', 'so happy', 'really happy',
        'made my day', 'good news', 'celebrate', 'won', 'passed', 'achieved', 'accomplished',
    ],
    sadness: [
        'sad', 'depressed', 'unhappy', 'miserable', 'heartbroken', 'lonely', 'hopeless',
        'worthless', 'empty', 'numb', 'grief', 'sorrow', 'despair', 'melancholy', 'gloomy',
        'devastated', 'crushed', 'shattered', 'broken', 'defeated', 'lost', 'helpless',
        'crying', 'tears', 'weeping', 'sobbing', 'mourning', 'miss', 'missing', 'gone',
        'left me', 'abandoned', 'fail', 'failed', 'failure', 'disappointed', 'let down',
        'down', 'feel down', 'feeling down', 'not okay', 'not ok', 'low', 'feeling low',
        'blue', 'feeling blue', 'heavy heart', 'hurting', 'aching', 'pain inside',
    ],
    anger: [
        'angry', 'furious', 'irritated', 'frustrated', 'annoyed', 'mad', 'rage', 'hate',
        'resentful', 'bitter', 'hostile', 'outraged', 'enraged', 'livid', 'fuming',
        'pissed', 'fed up', 'sick of', 'tired of', 'had enough', 'cant stand', "can't stand",
        'disgusted', 'revolted', 'infuriated', 'agitated', 'provoked', 'offended',
        'disrespected', 'unfair', 'injustice', 'betrayed', 'lied to', 'cheated',
        'backstabbed', 'manipulated', 'used', 'taken advantage', 'bullied', 'harassed',
    ],
    fear: [
        'scared', 'afraid', 'anxious', 'worried', 'nervous', 'terrified', 'panic',
        'dread', 'frightened', 'uneasy', 'tense', 'apprehensive', 'paranoid', 'phobia',
        'petrified', 'horrified', 'alarmed', 'startled', 'shaking', 'trembling',
        'nightmares', 'cant sleep', "can't sleep", 'insomnia', 'restless', 'on edge',
        'something bad', 'going to happen', 'unsafe', 'threat', 'danger',
    ],
    anxiety: [
        'anxious', 'stressed', 'overwhelmed', 'panicking', 'restless', 'worried',
        'tense', 'uneasy', 'nervous', 'on edge', 'racing thoughts', 'cant breathe',
        "can't breathe", 'suffocating', 'chest tight', 'heart racing', 'heart pounding',
        'overthinking', 'spiraling', 'doom', 'dread', 'impending', 'what if',
        'stressed out', 'under pressure', 'deadline', 'too much', 'cant cope',
        "can't cope", 'breaking down', 'falling apart', 'losing control', 'losing it',
        'freak out', 'freaking out', 'panic attack', 'hyperventilating',
    ],
    hope: [
        'hope', 'hopeful', 'optimistic', 'better', 'improving', 'looking up', 'positive',
        'bright', 'promising', 'encouraged', 'faith', 'believe', 'trust', 'confident',
        'getting better', 'making progress', 'step forward', 'turning point', 'new start',
        'fresh start', 'moving on', 'moving forward', 'recovery', 'healing', 'growing',
    ],
    love: [
        'love', 'care', 'affection', 'cherish', 'adore', 'appreciate', 'compassion',
        'warmth', 'connection', 'bond', 'close to', 'special', 'dear', 'precious',
        'soulmate', 'partner', 'relationship', 'together', 'intimacy', 'romantic',
        'miss them', 'miss you', 'thinking of', 'heart', 'devoted', 'loyal',
    ],
    loneliness: [
        'lonely', 'alone', 'isolated', 'disconnected', 'abandoned', 'forgotten',
        'invisible', 'unwanted', 'rejected', 'outcast', 'no friends', 'no one',
        'nobody cares', 'nobody likes', 'dont belong', "don't belong", 'outsider',
        'left out', 'excluded', 'ignored', 'unnoticed', 'by myself', 'all alone',
        'no one understands', 'nobody understands', 'dont fit in', "don't fit in",
    ],
    confusion: [
        'confused', 'lost', 'uncertain', 'unclear', 'bewildered', 'puzzled',
        'disoriented', 'unsure', 'indecisive', 'torn', 'conflicted', 'mixed feelings',
        'dont know', "don't know", 'not sure', 'cant decide', "can't decide",
        'which way', 'crossroads', 'stuck', 'stagnant', 'going nowhere', 'no direction',
    ],
    exhaustion: [
        'tired', 'exhausted', 'drained', 'burnt out', 'fatigued', 'weary', 'worn out',
        'depleted', 'overwhelmed', 'no energy', 'cant get up', "can't get up",
        'slug', 'sluggish', 'lethargic', 'zombie', 'running on empty', 'burned out',
        'burnout', 'overworked', 'no motivation', 'unmotivated', 'apathetic',
    ],
    guilt: [
        'guilty', 'guilt', 'ashamed', 'shame', 'regret', 'remorse', 'sorry',
        'my fault', 'blame myself', 'should have', 'shouldnt have', "shouldn't have",
        'messed up', 'screwed up', 'ruined', 'mistake', 'wrong', 'did wrong',
        'let everyone down', 'disappointed everyone', 'not good enough', 'inadequate',
    ],
    gratitude: [
        'thank', 'thanks', 'thankful', 'grateful', 'appreciate', 'blessed',
        'fortunate', 'lucky', 'gift', 'privilege', 'kind', 'generous', 'helped',
        'supportive', 'means a lot', 'thank you', 'so grateful', 'deeply grateful',
    ],
};

// ─── Negative Language Patterns ────────────────────────────────
const negativePatterns = [
    'never', 'always', "can't", 'cannot', "won't", 'nothing', 'nobody', 'no one',
    'hate', 'kill', 'die', 'death', 'suicide', 'hurt', 'pain', 'suffering',
    'worthless', 'useless', 'hopeless', 'pointless', 'give up', 'end it',
    'no point', 'why bother', "what's the point", 'waste', 'burden', 'toxic',
];

// ─── Crisis Keywords (immediate intervention needed) ────────────
const crisisKeywords = [
    'suicide', 'kill myself', 'end my life', 'want to die', 'rather be dead',
    'self harm', 'self-harm', 'cutting', 'hurt myself', 'no reason to live',
    'goodbye forever', 'final goodbye', 'ending it all', 'cant go on',
    "can't go on", 'take my life', 'pills', 'overdose', 'jump off', 'hang myself',
    'slit', 'bleed out', 'not worth living', 'better off dead', 'everyone would be better',
    'no one would miss', 'nobody would care if', 'disappear forever',
];

// ─── Greeting Patterns ────────────────────────────────────────
const greetingPatterns = [
    'hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening',
    'howdy', 'yo', 'sup', "what's up", 'whats up', 'greetings', 'namaste',
    'hola', 'hii', 'hiii', 'hiiii', 'helloo', 'hellooo',
];

// ─── Question Patterns ────────────────────────────────────────
const questionPatterns = [
    'what should i', 'what can i', 'how do i', 'how can i', 'can you help',
    'what do you suggest', 'any tips', 'any advice', 'how to', 'is it normal',
    'am i', 'should i', 'do you think', 'what do you think', 'tell me',
    'explain', 'why do i', 'why am i', 'why cant i', "why can't i",
];

// ─── Gratitude/Positive Feedback Patterns ──────────────────────
const gratitudePatterns = [
    'thank you', 'thanks', 'that helps', 'helpful', 'feel better',
    'you helped', 'appreciate', 'makes sense', 'good advice', 'i needed that',
    'means a lot', 'feeling better', 'that worked', 'great advice', 'useful',
];

// ─── Breathing/Exercise Request Patterns ───────────────────────
const breathingPatterns = [
    'breathing exercise', 'breathe', 'breathing', 'calm down',
    'deep breath', 'relax', 'relaxation', 'meditation', 'meditate',
    'grounding', 'ground myself', 'ground me', 'mindfulness', 'mindful',
    'body scan', 'progressive relaxation', 'calm me',
];

// ─── Conversation Intent Detection ─────────────────────────────
type ConversationIntent =
    | 'greeting'
    | 'crisis'
    | 'seeking_advice'
    | 'venting'
    | 'gratitude'
    | 'breathing_exercise'
    | 'short_response'
    | 'farewell'
    | 'general';

function detectIntent(text: string): ConversationIntent {
    const lower = text.toLowerCase().trim();
    const wordCount = lower.split(/\s+/).length;

    // Crisis — highest priority
    if (crisisKeywords.some(k => lower.includes(k))) return 'crisis';

    // Farewell
    if (/^(bye|goodbye|see you|take care|gotta go|gtg|later|good night|goodnight)\b/i.test(lower)) return 'farewell';

    // Breathing/exercise request
    if (breathingPatterns.some(p => lower.includes(p))) return 'breathing_exercise';

    // Gratitude
    if (gratitudePatterns.some(p => lower.includes(p))) return 'gratitude';

    // Greeting (only if message is short)
    if (wordCount <= 5 && greetingPatterns.some(g => lower.includes(g))) return 'greeting';

    // Seeking advice
    if (questionPatterns.some(q => lower.includes(q))) return 'seeking_advice';

    // Very short response (1-3 words)
    if (wordCount <= 3) return 'short_response';

    // Default: venting/sharing
    return 'venting';
}

// ─── Time-Aware Context ────────────────────────────────────────
function getTimeContext(): { period: string; greeting: string } {
    const hour = new Date().getHours();
    if (hour < 6) return { period: 'late_night', greeting: "It's late — I hope you're taking care of yourself" };
    if (hour < 12) return { period: 'morning', greeting: 'Good morning' };
    if (hour < 17) return { period: 'afternoon', greeting: 'Good afternoon' };
    if (hour < 21) return { period: 'evening', greeting: 'Good evening' };
    return { period: 'night', greeting: "It's getting late — I'm still here for you" };
}

// ─── Conversation Memory (per-session context) ─────────────────
export interface ConversationContext {
    messageCount: number;
    detectedEmotions: string[];
    dominantEmotionHistory: string[];
    topics: string[];
    hasAskedOpenQuestion: boolean;
    lastEmotion: string;
    sessionStartTime: Date;
    hasMentionedCrisis: boolean;
    sentimentTrend: number[]; // tracks sentiment over time
}

export function createConversationContext(): ConversationContext {
    return {
        messageCount: 0,
        detectedEmotions: [],
        dominantEmotionHistory: [],
        topics: [],
        hasAskedOpenQuestion: false,
        lastEmotion: 'neutral',
        sessionStartTime: new Date(),
        hasMentionedCrisis: false,
        sentimentTrend: [],
    };
}

// ─── Response Templates (100+ unique responses) ────────────────

const greetingResponses = [
    "Hi there! 😊 I'm glad you're here. How are you feeling right now?",
    "Hello! Welcome to your safe space. What's on your mind today?",
    "Hey! 👋 I'm here to listen. How has your day been so far?",
    "Hi! It takes courage to reach out, and I'm glad you did. How are you doing?",
    "Hello! 🌱 I'm all ears. What would you like to talk about today?",
    "Hey there! This is a judgment-free zone. Tell me, how are you really feeling?",
    "Hi! 💜 Whether it's something big or small, I'm here for it. What's going on?",
];

const farewellResponses = [
    "Take care of yourself! Remember, you can always come back whenever you need to talk. 💜",
    "Goodbye for now! I'm always here when you need me. Be kind to yourself today. 🌟",
    "See you soon! Remember — you're stronger than you think. Take care! 💪",
    "Take care! If anything comes up later, don't hesitate to come back. I'll be here. 🌿",
    "Goodbye! You did something brave by talking today. I hope the rest of your day brings you peace. ✨",
];

const gratitudeResponses = [
    "I'm really glad I could help! That means a lot to me. Remember, you can always come back. 😊",
    "You're very welcome! It's a privilege to be part of your journey. How else can I support you?",
    "I appreciate you saying that! 💜 You're making great progress just by being open about your feelings.",
    "That makes me happy to hear! You deserve support, and I'm glad I could provide some. 🌟",
    "You're so welcome! Remember, reaching out is a sign of strength. I'm always here for you. 🤗",
    "I'm glad that resonated with you. You're doing great — keep being this kind to yourself. 💪",
];

const shortResponseFollowUps = [
    "I'd love to hear more about that. Can you tell me what's going on?",
    "I'm listening. Would you like to share a bit more about how you're feeling?",
    "Take your time — there's no rush. What's on your mind?",
    "I'm here for you. Is there something specific you'd like to talk about?",
    "Sometimes it's hard to find the words. Just share whatever feels right.",
    "That's okay — we can go at your pace. What brought you here today?",
];

const breathingExercises = [
    "Let's try the **4-7-8 breathing technique** together:\n\n🫁 **Breathe in** slowly through your nose for **4 seconds**\n⏸️ **Hold** your breath gently for **7 seconds**\n💨 **Exhale** slowly through your mouth for **8 seconds**\n\nRepeat this 3–4 times. This activates your body's natural calming system. How do you feel?",
    "Here's a simple **box breathing** exercise:\n\n⬆️ **Inhale** for 4 seconds\n➡️ **Hold** for 4 seconds\n⬇️ **Exhale** for 4 seconds\n⬅️ **Hold** for 4 seconds\n\nImagine tracing the sides of a box as you breathe. Try it 4–5 times and tell me how it feels.",
    "Let's do the **5-4-3-2-1 grounding exercise**:\n\n👀 Name **5 things** you can see\n✋ **4 things** you can touch\n👂 **3 things** you can hear\n👃 **2 things** you can smell\n👅 **1 thing** you can taste\n\nThis brings your mind back to the present moment. Take your time with each one.",
    "Try this **progressive muscle relaxation**:\n\n1. Start with your **toes** — clench them tight for 5 seconds, then release\n2. Move to your **calves** — tense and release\n3. Work up through your **thighs**, **stomach**, **hands**, **arms**, **shoulders**, **face**\n\nNotice the difference between tension and relaxation. This helps release physical stress. 🧘",
    "Here's a **counting breath** technique:\n\n🫁 Breathe in normally, then when you exhale, count **\"one\"**\n🫁 Next exhale, count **\"two\"**\n🫁 Continue until you reach **ten**, then start over\n\nIf your mind wanders, gently start back at one. This is normal and part of the practice. How are you feeling right now?",
];

const crisisResponses = [
    "I'm really concerned about what you've shared, and I want you to know that **you matter deeply**. What you're feeling right now is valid, but please know there is help available.\n\n🆘 **India**: iCALL: 9152987821 | Vandrevala Foundation: 1860-2662-345\n📞 **International**: 988 Suicide & Crisis Lifeline (Call/Text 988)\n💬 **Crisis Text Line**: Text HOME to 741741\n\nPlease reach out to one of these — they're trained professionals who genuinely want to help. You don't have to face this alone. 💜",
    "I hear you, and I'm glad you told me this. **Your life has value**, even when it doesn't feel that way. Please consider reaching out to someone who can help right now:\n\n📱 **iCALL**: 9152987821 (Mon-Sat, 8am-10pm)\n📞 **Vandrevala Foundation**: 1860-2662-345 (24/7)\n🤝 **Sneha India**: 044-24640050 (24/7)\n\nYou deserve support from someone trained to help. Will you consider calling one of these numbers? I'm here with you. 🤍",
];

// Emotion-specific responses — 8-12 variants each
const emotionResponses: { [key: string]: { empathy: string[]; reflection: string[]; coping: string[] } } = {
    sadness: {
        empathy: [
            "I hear the sadness in your words, and I want you to know that it's completely valid. You don't have to pretend everything is fine here.",
            "Thank you for trusting me with this. Sadness can feel like a heavy weight — and carrying it alone makes it heavier.",
            "I'm sorry you're going through this. It takes real courage to acknowledge when we're hurting.",
            "Your feelings matter, and so do you. Sometimes sadness needs to be felt before it can pass.",
            "It sounds like you're carrying a lot right now. You don't have to have all the answers — just being honest about how you feel is enough.",
            "I wish I could take the sadness away. What I can do is be here with you through it.",
            "Sadness often comes in waves. Right now you might be in a deep one, but it won't last forever.",
            "You're not weak for feeling sad. It means you care deeply — and that's a beautiful quality.",
        ],
        reflection: [
            "Can you tell me a bit more about what's been making you feel this way?",
            "When did this sadness start? Sometimes understanding the trigger helps us process it.",
            "Is there a particular situation or person connected to how you're feeling?",
            "On a scale of 1-10, how heavy does this feel right now? There's no wrong answer.",
            "Have you felt this way before? If so, what helped you get through it last time?",
        ],
        coping: [
            "Something that might help: try writing down 3 things — no matter how small — that you're grateful for today. It doesn't erase the sadness, but it can shift your perspective slightly.",
            "When sadness feels overwhelming, physical movement can help — even a short 5-minute walk. Your body and mind are connected.",
            "Try reaching out to someone you trust today — even a simple text. Connection is one of the strongest antidotes to sadness.",
            "Give yourself permission to be sad right now. Then, when you're ready, try doing one small thing that usually brings you comfort.",
        ],
    },
    anxiety: {
        empathy: [
            "Anxiety can feel so overwhelming — like your mind won't stop racing. I hear you, and you're not alone in this.",
            "That sounds really intense. When anxiety hits, it can feel like everything is too much. You're doing the right thing by talking about it.",
            "I understand that anxious feeling. Your mind is trying to protect you, even if it's going into overdrive right now.",
            "Anxiety can make everything feel urgent and impossible. But right now, in this moment, you're safe.",
            "I can tell this is weighing on you. Remember — anxiety lies to us. It makes things feel worse than they actually are.",
            "You're not failing because you feel anxious. You're human. And reaching out takes strength.",
            "So many people experience what you're describing. You're not broken — your nervous system is just working overtime.",
        ],
        reflection: [
            "What's the biggest worry on your mind right now? Sometimes naming it takes away some of its power.",
            "Is this a familiar anxiety, or is it something new? Understanding the pattern can help.",
            "Have you eaten today? Had some water? Sometimes anxiety gets worse when our basic needs aren't met.",
            "What does the anxiety feel like physically? Tight chest? Racing heart? Your body gives important clues.",
        ],
        coping: [
            "Let's try something: Take a slow, deep breath in for 4 counts, hold for 4, out for 6. The extended exhale activates your calming nervous system.",
            "Try the 5-4-3-2-1 grounding technique: Name 5 things you see, 4 you touch, 3 you hear, 2 you smell, 1 you taste. It anchors your mind to the present.",
            "When anxious thoughts spiral, try asking: 'Will this matter in 5 years?' If not, it probably deserves 5 minutes of worry, not 5 hours.",
            "Cold water on your wrists or face can quickly activate your body's dive reflex, which naturally slows your heart rate. It's a quick anxiety hack.",
        ],
    },
    anger: {
        empathy: [
            "It sounds like something has really gotten under your skin. Your anger is valid — you're allowed to feel frustrated.",
            "I can tell this situation has been incredibly unfair. It makes sense that you'd feel angry about it.",
            "Anger often comes from feeling unheard or disrespected. You deserve to be treated better than that.",
            "Thank you for expressing this. It's healthier to acknowledge anger than to bottle it up inside.",
            "What you're describing would make anyone angry. Your reaction is completely understandable.",
            "Sometimes anger is a signal that a boundary has been crossed. It's your mind telling you something needs to change.",
        ],
        reflection: [
            "What triggered this feeling? Understanding the root can help you decide what to do next.",
            "Is this anger about a specific situation, or has it been building up over time?",
            "Sometimes anger masks other feelings — like hurt, disappointment, or fear. Do any of those resonate?",
            "Who or what is this anger directed at? Sometimes we're actually angry at a situation, not a person.",
        ],
        coping: [
            "When anger is hot, physical release helps: Try going for a brisk walk, doing pushups, or even squeezing an ice cube hard. It channels the energy constructively.",
            "Write an uncensored letter about what's making you angry — get everything out. You never have to send it. The act of writing is the therapy.",
            "Try the 'STOP' technique: Stop what you're doing → Take a breath → Observe your feelings → Proceed mindfully.",
            "Splashing cold water on your face can interrupt the anger response. It activates the mammalian dive reflex.",
        ],
    },
    fear: {
        empathy: [
            "Being scared is one of the hardest feelings to sit with. Thank you for trusting me with this.",
            "Fear can feel paralyzing. I want you to know that right now, in this moment, you are safe.",
            "It takes courage to admit when we're afraid. That courage is already a sign of your strength.",
            "I hear your fear, and I take it seriously. You don't have to face this alone.",
            "Sometimes fear makes everything feel bigger and more dangerous than it is. But your feelings are still valid.",
        ],
        reflection: [
            "What specifically is frightening you right now? Sometimes breaking it down into specifics makes it more manageable.",
            "Is this a fear about something happening now, or something that might happen in the future?",
            "Have you faced something similar before? If so, you have evidence that you can survive this.",
        ],
        coping: [
            "When fear takes over, try planting your feet firmly on the ground and feeling the floor beneath you. You are here. You are present. You are safe.",
            "Try naming the fear out loud: 'I am afraid of ____.' Speaking it takes away some of its invisible power.",
            "Challenge the fear: What's the worst that could happen? Now what's the most likely thing that will happen? They're usually very different.",
        ],
    },
    loneliness: {
        empathy: [
            "Loneliness can feel like such a deep ache. I'm glad you reached out — that already shows you're not as alone as it feels.",
            "Feeling disconnected from others is incredibly painful. You deserve meaningful connection.",
            "I hear you. Sometimes the loneliest feeling is being surrounded by people who don't truly see you.",
            "You're not invisible, even when loneliness tries to convince you otherwise. I see you, and your feelings matter.",
            "Being lonely doesn't mean you're unlikeable or unworthy. It often means you're craving deeper, more authentic connections.",
        ],
        reflection: [
            "When did this feeling of loneliness start? Was there a specific change in your life?",
            "Is there anyone — even one person — you feel safe reaching out to right now?",
            "Do you feel lonely even around others, or mainly when you're physically alone?",
        ],
        coping: [
            "One small step: Send a simple 'thinking of you' text to someone — anyone. Connection often starts with a tiny brave act.",
            "Try visiting a public space — a cafe, library, or park. Sometimes just being around people, even without talking, can ease loneliness.",
            "Consider joining an online community around something you enjoy. Shared interests are the foundation of lasting friendships.",
        ],
    },
    exhaustion: {
        empathy: [
            "Running on empty is not sustainable, and it sounds like you've been pushing yourself for too long. You deserve rest.",
            "Exhaustion affects everything — your mood, your thinking, your patience. It makes sense that you're struggling.",
            "You can't pour from an empty cup. It's okay to stop and refill yours.",
            "It sounds like you've been carrying a heavy load. Sometimes the bravest thing is admitting we need a break.",
            "Burnout is real, and it's not a sign of weakness. It's a sign you've been trying too hard for too long.",
        ],
        reflection: [
            "What's been draining your energy the most? Work? Relationships? Emotional stress?",
            "When was the last time you did something purely for yourself — not for anyone else?",
            "Are you sleeping enough? Sometimes exhaustion starts with disrupted sleep.",
        ],
        coping: [
            "Start with the basics: Have you had water today? A proper meal? Sometimes exhaustion is partly physical.",
            "Give yourself permission for a 'micro-rest': Close your eyes for 60 seconds. Set a timer. Just breathe. That's it.",
            "Try the two-minute rule: Pick one small task you've been avoiding. If it takes less than 2 minutes, just do it. Small wins build energy.",
        ],
    },
    guilt: {
        empathy: [
            "Guilt is one of the heaviest emotions to carry. I hear that you're being really hard on yourself right now.",
            "It sounds like you're holding yourself to a very high standard. Remember — everyone makes mistakes. It's how we learn.",
            "Guilt often comes from caring deeply. The fact that you feel this way shows you have a good heart.",
            "You deserve the same compassion you'd give a close friend. Would you judge them as harshly as you're judging yourself?",
        ],
        reflection: [
            "What exactly is making you feel guilty? Sometimes examining it closely reveals we're being unfair to ourselves.",
            "Is this guilt about something you did, or something you think you should have done?",
            "Who would you need forgiveness from? Sometimes the hardest person to forgive is ourselves.",
        ],
        coping: [
            "Try writing yourself a letter of forgiveness — as if you were writing to a dear friend who made the same mistake.",
            "Ask yourself: Did I do the best I could with what I knew at the time? Usually the answer is yes.",
            "If the guilt is about hurting someone, consider a genuine apology. It's never too late to make things right.",
        ],
    },
    confusion: {
        empathy: [
            "Feeling confused and uncertain is uncomfortable, but it often means you're at a crossroads — and that means growth is possible.",
            "It's okay not to have all the answers. Life is complex, and confusion is a natural response to complexity.",
            "I can hear how unsettled you feel. Not knowing which direction to go can be really stressful.",
        ],
        reflection: [
            "What specifically feels unclear right now? Sometimes breaking it into smaller pieces helps.",
            "If you had to choose right now — without overthinking — what does your gut tell you?",
            "What would you advise your best friend in this exact situation?",
        ],
        coping: [
            "Try writing a pros and cons list — not to find a perfect answer, but to organize your thoughts.",
            "Sometimes confusion lifts when we stop trying to force a decision. Give yourself permission to sit with uncertainty for a day.",
            "Talk it through with someone you trust. Sometimes saying things out loud reveals what we already know inside.",
        ],
    },
    hope: {
        empathy: [
            "I'm so glad to hear some hope in your words! That takes real strength, especially when things have been tough. 🌟",
            "Hope is powerful. Hold onto that feeling — it's your mind telling you that things can get better.",
            "That's beautiful! Progress isn't always linear, but the fact that you can see hope means you're moving forward. 💪",
        ],
        reflection: [
            "What's giving you this sense of hope? Understanding it can help you recreate it.",
            "How does this hopeful feeling compare to how you felt a week ago? Noticing progress matters.",
        ],
        coping: [
            "Write down this moment of hope — the date, what triggered it, how it feels. On harder days, you can look back and remember: hope is real.",
            "Channel this energy into one small step forward today. Momentum builds on moments like this.",
        ],
    },
    gratitude: {
        empathy: [
            "That's wonderful to hear! Gratitude is one of the most powerful tools for mental wellbeing. Keep nurturing it. 🌱",
            "I love that you're recognizing the good things. It doesn't erase the hard parts, but it brightens the picture. ✨",
        ],
        reflection: [
            "What are you feeling most grateful for right now?",
        ],
        coping: [
            "Consider starting a gratitude journal — writing down 3 things each day. Even tiny things count. Research shows this genuinely improves happiness over time.",
        ],
    },
    love: {
        empathy: [
            "Love is such a powerful emotion. I can hear how much this person or connection means to you. 💜",
            "It sounds like you have a deep capacity for love. That's a beautiful quality.",
        ],
        reflection: [
            "Tell me more about this connection. What makes it special to you?",
            "Has anything changed recently in this relationship that's on your mind?",
        ],
        coping: [
            "Healthy relationships thrive on communication. Consider sharing what you've told me with the person you love.",
        ],
    },
    neutral: {
        empathy: [
            "Thank you for sharing that with me. I'm here to listen and support you however I can.",
            "I appreciate you opening up. Would you like to tell me more about how you're feeling?",
            "I'm here for you, whatever you need to talk about. This is your safe space.",
            "Your feelings are valid, no matter what they are. What else is on your mind?",
        ],
        reflection: [
            "How would you describe what you're feeling right now in one word?",
            "Is there something specific that brought you here today?",
            "Sometimes we need to talk without knowing exactly what about. That's perfectly okay.",
        ],
        coping: [
            "Consider doing a quick emotional check-in with yourself: Close your eyes, take 3 breaths, and ask yourself 'What am I really feeling?' The first answer that comes is usually the honest one.",
            "Try journaling for 5 minutes — just stream-of-consciousness writing. You might surprise yourself with what comes out.",
        ],
    },
};

// ─── Context-Aware Response Generation ─────────────────────────

function buildContextualResponse(
    analysis: EmotionAnalysis,
    intent: ConversationIntent,
    context: ConversationContext,
    text: string,
): string {
    const { dominantEmotion, isCrisis } = analysis;

    // ── Crisis Response (highest priority) ──
    if (isCrisis || intent === 'crisis') {
        return crisisResponses[Math.floor(Math.random() * crisisResponses.length)];
    }

    // ── Greeting ──
    if (intent === 'greeting') {
        if (context.messageCount === 0) {
            return greetingResponses[Math.floor(Math.random() * greetingResponses.length)];
        }
        const timeCtx = getTimeContext();
        return `${timeCtx.greeting}! 😊 Welcome back. How have things been since we last talked?`;
    }

    // ── Farewell ──
    if (intent === 'farewell') {
        return farewellResponses[Math.floor(Math.random() * farewellResponses.length)];
    }

    // ── Gratitude ──
    if (intent === 'gratitude') {
        return gratitudeResponses[Math.floor(Math.random() * gratitudeResponses.length)];
    }

    // ── Breathing Exercise ──
    if (intent === 'breathing_exercise') {
        return breathingExercises[Math.floor(Math.random() * breathingExercises.length)];
    }

    // ── Short Response — ask for more ──
    if (intent === 'short_response' && context.messageCount <= 2) {
        return shortResponseFollowUps[Math.floor(Math.random() * shortResponseFollowUps.length)];
    }

    // ── Emotion-Based Response ──
    const emotionData = emotionResponses[dominantEmotion] || emotionResponses['neutral'];
    const parts: string[] = [];

    // Part 1: Empathy statement
    const empathyPool = emotionData.empathy;
    parts.push(empathyPool[Math.floor(Math.random() * empathyPool.length)]);

    // Part 2: Reflection question (if not too many questions already)
    if (!context.hasAskedOpenQuestion || context.messageCount % 3 === 0) {
        const reflectionPool = emotionData.reflection;
        if (reflectionPool && reflectionPool.length > 0) {
            parts.push('\n\n' + reflectionPool[Math.floor(Math.random() * reflectionPool.length)]);
        }
    }

    // Part 3: Coping strategy (after 2-3 exchanges, or if seeking advice)
    if (intent === 'seeking_advice' || context.messageCount >= 2) {
        const copingPool = emotionData.coping;
        if (copingPool && copingPool.length > 0) {
            parts.push('\n\n💡 ' + copingPool[Math.floor(Math.random() * copingPool.length)]);
        }
    }

    // Part 4: Mood trend observation (after 4+ messages)
    if (context.messageCount >= 4 && context.sentimentTrend.length >= 3) {
        const recent = context.sentimentTrend.slice(-3);
        const avgRecent = recent.reduce((a, b) => a + b, 0) / recent.length;
        const earlier = context.sentimentTrend.slice(0, -3);
        if (earlier.length > 0) {
            const avgEarlier = earlier.reduce((a, b) => a + b, 0) / earlier.length;
            if (avgRecent > avgEarlier + 0.2) {
                parts.push('\n\n📈 I notice your mood seems to be improving as we talk — that\'s a really positive sign!');
            }
        }
    }

    return parts.join('');
}

// ─── Public API (same interface as before) ─────────────────────

export interface EmotionAnalysis {
    sentiment: number;        // -1 to 1
    emotions: { [key: string]: number };
    dominantEmotion: string;
    keywords: string[];
    negativeRepetition: number;
    vocabularyRichness: number;
    isCrisis: boolean;
    recommendations: string[];
    supportiveResponse: string;
}

export function analyzeText(text: string, context?: ConversationContext): EmotionAnalysis {
    const lowerText = text.toLowerCase();
    const words = lowerText.split(/\s+/).filter(w => w.length > 0);
    const uniqueWords = new Set(words);

    // Check for crisis keywords
    const isCrisis = crisisKeywords.some(keyword => lowerText.includes(keyword));

    // Detect emotions
    const emotions: { [key: string]: number } = {};
    let totalEmotionScore = 0;

    for (const [emotion, keywords] of Object.entries(emotionKeywords)) {
        let score = 0;
        for (const keyword of keywords) {
            // Use includes for multi-word phrases, regex for single words
            if (keyword.includes(' ')) {
                if (lowerText.includes(keyword)) score += 1;
            } else {
                const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
                const matches = lowerText.match(regex);
                if (matches) score += matches.length;
            }
        }
        emotions[emotion] = score;
        totalEmotionScore += score;
    }

    // Normalize emotion scores
    if (totalEmotionScore > 0) {
        for (const emotion of Object.keys(emotions)) {
            emotions[emotion] = emotions[emotion] / totalEmotionScore;
        }
    }

    // Find dominant emotion
    let dominantEmotion = 'neutral';
    let maxScore = 0;
    for (const [emotion, score] of Object.entries(emotions)) {
        if (score > maxScore) {
            maxScore = score;
            dominantEmotion = emotion;
        }
    }

    // Calculate sentiment
    const positiveEmotions = ['joy', 'hope', 'love', 'gratitude'];
    const negativeEmotions = ['sadness', 'anger', 'fear', 'anxiety', 'loneliness', 'exhaustion', 'guilt', 'confusion'];

    let positiveScore = 0;
    let negativeScore = 0;

    for (const e of positiveEmotions) positiveScore += emotions[e] || 0;
    for (const e of negativeEmotions) negativeScore += emotions[e] || 0;

    const sentiment = positiveScore > 0 || negativeScore > 0
        ? (positiveScore - negativeScore) / (positiveScore + negativeScore)
        : 0;

    // Negative repetition count
    let negativeRepetition = 0;
    for (const pattern of negativePatterns) {
        const regex = new RegExp(`\\b${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        const matches = lowerText.match(regex);
        if (matches) negativeRepetition += matches.length;
    }

    // Vocabulary richness (type-token ratio)
    const vocabularyRichness = words.length > 0 ? uniqueWords.size / words.length : 0;

    // Extract found keywords
    const foundKeywords: string[] = [];
    for (const [, keywords] of Object.entries(emotionKeywords)) {
        for (const keyword of keywords) {
            if (lowerText.includes(keyword) && !foundKeywords.includes(keyword)) {
                foundKeywords.push(keyword);
            }
        }
    }

    // Detect intent
    const intent = detectIntent(text);

    // Update context if provided
    if (context) {
        context.messageCount++;
        context.lastEmotion = dominantEmotion;
        context.dominantEmotionHistory.push(dominantEmotion);
        context.sentimentTrend.push(sentiment);
        if (isCrisis) context.hasMentionedCrisis = true;
        foundKeywords.forEach(k => {
            if (!context.topics.includes(k)) context.topics.push(k);
        });
    }

    // Build contextual response
    const ctx = context || createConversationContext();
    const supportiveResponse = buildContextualResponse(
        { sentiment, emotions, dominantEmotion, keywords: foundKeywords, negativeRepetition, vocabularyRichness, isCrisis, recommendations: [], supportiveResponse: '' },
        intent,
        ctx,
        text,
    );

    // Build recommendations
    const emotionData = emotionResponses[dominantEmotion] || emotionResponses['neutral'];
    const recommendations = emotionData.coping
        ? emotionData.coping.slice(0, 3)
        : ['Consider keeping a mood journal to track patterns.', 'Practice self-compassion — talk to yourself as you would a good friend.', 'Remember that seeking help is a sign of strength.'];

    if (isCrisis) {
        recommendations.unshift(
            '🆘 iCALL: 9152987821 | Vandrevala Foundation: 1860-2662-345',
            '📞 988 Suicide & Crisis Lifeline (Call/Text 988)',
            'Please consider talking to a mental health professional.',
        );
    }

    // Mark that we asked a question (to avoid repetitive questioning)
    if (context && supportiveResponse.includes('?')) {
        context.hasAskedOpenQuestion = true;
    }

    return {
        sentiment,
        emotions,
        dominantEmotion,
        keywords: foundKeywords.slice(0, 10),
        negativeRepetition,
        vocabularyRichness,
        isCrisis,
        recommendations: recommendations.slice(0, 3),
        supportiveResponse,
    };
}

export function generateResponse(analysis: EmotionAnalysis): string {
    return analysis.supportiveResponse;
}

export function getRecommendations(analysis: EmotionAnalysis): string[] {
    return analysis.recommendations;
}
