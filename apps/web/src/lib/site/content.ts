import type { Who } from "@/lib/art";
/**
 * Every word of the public website, in English and Arabic: [English, Arabic]. Used on the server only; client parts get their words as props.
 * Names, texts, prices and availability of games and plans are not here: they come from the database, where the admin portal changes them.
 */
export type Pair = readonly [en: string, ar: string];
export interface Person { id: Who; name: Pair; role: Pair; line: Pair; bio: Pair; skills: Pair[] }
export const PEOPLE: Person[] = [
  { id: "lux", name: ["LUX", "لوكس"], role: ["Your guide", "مرشدك"], line: ["Tell me your mood. I will find the game.", "أخبرني بمزاجك، وأنا أجد لك اللعبة."],
    bio: ["A small robot with a big halo. LUX knows every game in the arena, explains the rules in one breath and remembers what you came for.", "روبوت صغير بهالة كبيرة. يعرف لوكس كل ألعاب الأرينا، ويشرح القواعد في لحظة، ولا ينسى ما جئت من أجله."],
    skills: [["Finds a game for any mood", "يجد لعبة تناسب كل مزاج"], ["Explains the rules", "يشرح القواعد"], ["Speaks English and Arabic", "يتحدث العربية والإنجليزية"]] },
  { id: "raiden", name: ["RAIDEN", "رايدن"], role: ["Treasure hunter", "صائد الكنوز"], line: ["If it is hidden, it wants to be found.", "كل ما هو مخفي ينتظر من يعثر عليه."],
    bio: ["RAIDEN reads old maps the way others read messages. A lantern, a scarf and far too much patience: that is all this hunter needs.", "يقرأ رايدن الخرائط القديمة كما يقرأ غيره الرسائل. فانوس ووشاح وصبر طويل، وهذا كل ما يحتاج إليه."],
    skills: [["Spots what others walk past", "يلاحظ ما يمر به غيره"], ["Never loses the trail", "لا يفقد الأثر أبدًا"], ["Lights the darkest room", "ينير أظلم غرفة"]] },
  { id: "nova", name: ["NOVA", "نوفا"], role: ["Escape specialist", "خبيرة الهروب"], line: ["Every locked door is a question.", "كل باب مغلق هو سؤال."],
    bio: ["NOVA has never met a lock that stayed shut. Quiet, quick and always three moves ahead, with a glowing lock cube she built herself.", "لم تجد نوفا قفلًا صمد أمامها. هادئة وسريعة وتسبق الجميع بثلاث خطوات، ومعها مكعب أقفال مضيء صنعته بنفسها."],
    skills: [["Opens what stays closed", "تفتح المغلق"], ["Thinks three moves ahead", "تفكر بثلاث خطوات مسبقًا"], ["Leaves without a sound", "تغادر دون صوت"]] },
  { id: "blaze", name: ["BLAZE", "بليز"], role: ["All-round athlete", "رياضي شامل"], line: ["One more shot. Always one more.", "رمية أخرى، دائمًا رمية أخرى."],
    bio: ["If it bounces, rolls or flies, BLAZE has already tried to score with it. Loud on the court, first to shake hands afterwards.", "كل ما يرتد أو يتدحرج أو يطير جرّب بليز أن يسجّل به. صاخب في الملعب، وأول من يصافح بعد المباراة."],
    skills: [["Shoots from anywhere", "يرمي من أي مكان"], ["Lifts the whole team", "يرفع معنويات الفريق"], ["Gets better under pressure", "يتألق تحت الضغط"]] },
  { id: "pixel", name: ["PIXEL", "بيكسل"], role: ["Puzzle inventor", "مخترعة الألغاز"], line: ["It is not broken. It is unsolved.", "ليس معطلًا، بل لم يُحل بعد."],
    bio: ["PIXEL builds puzzles, breaks them and builds better ones. The coat has eleven pockets and there is a screwdriver in ten of them.", "تبني بيكسل الألغاز ثم تفككها وتبني أفضل منها. في معطفها أحد عشر جيبًا، وفي عشرة منها مفك."],
    skills: [["Sees patterns everywhere", "ترى الأنماط في كل مكان"], ["Builds a tool for anything", "تصنع أداة لكل شيء"], ["Explains hard things simply", "تبسّط الأمور الصعبة"]] },
  { id: "nitro", name: ["NITRO", "نيترو"], role: ["Racing driver", "سائق سباقات"], line: ["Blink and you missed it.", "إن رمشت فاتك المشهد."],
    bio: ["The visor goes up for one thing only: shaking hands after the race. Until then, NITRO sees nothing but the next corner.", "لا يرفع نيترو واقي خوذته إلا ليصافح منافسه بعد السباق. وحتى ذلك الحين لا يرى سوى المنعطف التالي."],
    skills: [["Reacts in a heartbeat", "ردّ فعل في لمح البصر"], ["Finds the fastest line", "يجد أسرع مسار"], ["Stays calm at top speed", "هادئ في أقصى سرعة"]] },
];
/** Which character hosts a game. A game without a host of its own is hosted by LUX. */
const HOSTS: Record<string, Who | undefined> = { "xo-clash": "lux", "memory-clash": "pixel", "reflex-battle": "nitro", "tower-clash": "pixel", "basket-clash": "blaze", "block-battle": "pixel", "lush-hunt": "raiden", "lush-escape": "nova", "lush-clash": "blaze", "air-hockey": "nitro", "target-clash": "raiden", "penalty-clash": "blaze", "survival-run": "nitro", "math-rush": "pixel", "word-war": "nova", "connect-clash": "lux", "pool-clash": "nitro", "carrom-clash": "raiden", "chess-clash": "nova" };
export const hostOf = (artwork: string): Who => HOSTS[artwork] ?? "lux";

/** LUX answers with these fixed rules and the game catalogue. No AI service is involved. `pick` names games by their picture key; `null` means one open game at random. */
export interface Mood { id: string; t: Pair; say: Pair; pick: string[] | null; pose: string; words: string[] }
export const MOODS: Mood[] = [
  { id: "quick", t: ["Quick games", "ألعاب سريعة"], say: ["Three games you finish in a minute or less.", "ثلاث ألعاب تنتهي في دقيقة أو أقل."], pick: ["reflex-battle", "basket-clash", "tower-clash"], pose: "run", words: ["quick", "fast", "short", "minute", "سريع", "قصير", "دقيقة"] },
  { id: "brain", t: ["Brain challenges", "تحديات ذهنية"], say: ["Slow down and think. These reward a good memory and a plan.", "تمهّل وفكّر. هذه الألعاب تكافئ الذاكرة والتخطيط."], pick: ["memory-clash", "xo-clash", "block-battle"], pose: "think", words: ["brain", "think", "puzzle", "memory", "smart", "ذهن", "تفكير", "ألغاز", "لغز", "ذاكرة"] },
  { id: "adventure", t: ["Adventure games", "ألعاب مغامرة"], say: ["Worlds to explore and doors to open. Each card says whether the game is open yet.", "عوالم تستكشفها وأبواب تفتحها. توضح كل بطاقة هل اللعبة متاحة الآن."], pick: ["lush-hunt", "lush-escape", "tower-clash"], pose: "point", words: ["adventure", "treasure", "escape", "hunt", "story", "مغامر", "كنز", "هروب"] },
  { id: "sports", t: ["Sports games", "ألعاب رياضية"], say: ["Ready, aim, score. Each card says whether the game is open yet.", "استعد وصوّب وسجّل. توضح كل بطاقة هل اللعبة متاحة الآن."], pick: ["basket-clash", "penalty-clash", "air-hockey"], pose: "celebrate", words: ["sport", "ball", "basket", "football", "goal", "رياض", "كرة", "سلة", "هدف"] },
  { id: "friends", t: ["Play with friends", "العب مع الأصدقاء"], say: ["Open a room, share the code and play live. These work best together.", "افتح غرفة وشارك الرمز والعبوا مباشرة. هذه الأفضل مع الأصدقاء."], pick: ["xo-clash", "basket-clash", "memory-clash"], pose: "present", words: ["friend", "together", "multiplayer", "team", "صديق", "أصدقاء", "معًا", "جماعي"] },
  { id: "surprise", t: ["Surprise me", "فاجئني"], say: ["I picked one for you. No take-backs.", "اخترت لك واحدة، ولا تراجع."], pick: null, pose: "celebrate", words: ["surprise", "random", "anything", "any", "فاجئ", "عشوائي", "أي شيء"] },
];
export const STEPS: { toy: string; title: Pair; text: Pair }[] = [
  { toy: "ticket", title: ["Create your account", "أنشئ حسابك"], text: ["An email address is enough. It is free, and no card is asked for.", "يكفي بريد إلكتروني. الحساب مجاني ولا تُطلب بطاقة."] },
  { toy: "pad", title: ["Find your game", "اعثر على لعبتك"], text: ["Browse the library, or tell LUX what you feel like.", "تصفّح المكتبة، أو أخبر لوكس بما ترغب فيه."] },
  { toy: "versus", title: ["Play solo or with friends", "العب وحدك أو مع الأصدقاء"], text: ["Practise first, then open a room and share the code.", "تدرّب أولًا، ثم افتح غرفة وشارك الرمز."] },
  { toy: "trophy", title: ["Get better", "طوّر مهارتك"], text: ["Climb the leaderboards and unlock achievements. The server checks every score.", "اصعد في قوائم المتصدرين وافتح الإنجازات. الخادم يتحقق من كل نتيجة."] },
];
export const FEATS: Pair[] = [["Public rooms", "غرف عامة"], ["Private rooms", "غرف خاصة"], ["Leaderboards", "قوائم المتصدرين"], ["Achievements", "الإنجازات"], ["Friends", "الأصدقاء"]];
export const CATEGORIES: { id: string; name: Pair }[] = [{ id: "all", name: ["All", "الكل"] }, { id: "arcade", name: ["Arcade", "أركيد"] }, { id: "brain", name: ["Brain games", "ذهنية"] }, { id: "puzzle", name: ["Puzzle", "ألغاز"] }, { id: "classic", name: ["Classic", "كلاسيكية"] }, { id: "sports", name: ["Sports", "رياضية"] }, { id: "adventure", name: ["Adventure", "مغامرات"] }, { id: "multiplayer", name: ["Multiplayer", "لعب جماعي"] }];
/** Questions the website answers itself. The others come from the database. {games} is filled in with the games that are open. */
export const QUESTIONS: { q: Pair; a: Pair }[] = [
  { q: ["How do I register?", "كيف أسجّل؟"], a: ["With an email address and a password. You confirm the address with a code. Registration is free, and you must meet the minimum age shown there.", "ببريد إلكتروني وكلمة مرور، ثم تؤكد البريد برمز. التسجيل مجاني، ويجب أن تستوفي الحد الأدنى للعمر الظاهر هناك."] },
  { q: ["Which games can I play today?", "أي الألعاب متاحة اليوم؟"], a: ["These are open: {games}. The others say Coming soon until they are ready.", "هذه الألعاب متاحة: {games}. تظهر عبارة «قريبًا» على البقية حتى تجهز."] },
  { q: ["How do I play with friends?", "كيف ألعب مع أصدقائي؟"], a: ["Open a private room and send them the code. Or join a public room and meet someone new.", "افتح غرفة خاصة وأرسل إليهم الرمز، أو انضم إلى غرفة عامة وقابل لاعبًا جديدًا."] },
  { q: ["What can I play on?", "على أي جهاز ألعب؟"], a: ["Any phone, tablet or computer with a current browser. There is nothing to install.", "على أي هاتف أو جهاز لوحي أو كمبيوتر بمتصفح حديث، دون تثبيت أي شيء."] },
  { q: ["How is my account protected?", "كيف يُحمى حسابي؟"], a: ["Your email address is confirmed with a code. In your settings you can turn on two-step sign-in, see every signed-in device and sign any of them out.", "يُؤكَّد بريدك برمز، ومن إعداداتك يمكنك تفعيل تسجيل الدخول بخطوتين، ورؤية كل جهاز مسجّل الدخول وتسجيل خروج أي منها."] },
];
/** Only when the database cannot be read. */
export const QUESTIONS_SPARE: { q: Pair; a: Pair }[] = [
  { q: ["Are points worth money?", "هل للنقاط قيمة مالية؟"], a: ["No. There is no wagering and there are no cash prizes. Points cannot be bought, sent or paid out.", "لا. لا رهانات ولا جوائز نقدية، والنقاط لا تُشترى ولا تُرسل ولا تُصرف."] },
  { q: ["Does membership help me win?", "هل تساعدني العضوية على الفوز؟"], a: ["No. Every game is free. Paid plans only add comfort and looks. They never change scoring or matchmaking.", "لا. كل الألعاب مجانية. تضيف الخطط المدفوعة الراحة والمظاهر فقط، ولا تغيّر النتائج أو اختيار المنافسين."] },
  { q: ["Can I limit my playing time?", "هل يمكنني تحديد وقت اللعب؟"], a: ["Yes. Set a daily limit, take a break or close play for months in your settings.", "نعم. حدّد مدة يومية أو خذ استراحة أو أوقف اللعب عدة أشهر من إعداداتك."] },
];
export const W = {
  lead: ["Discover original games, unforgettable characters and exciting multiplayer challenges. Your next adventure begins at Nexora Gaming.", "اكتشف ألعابًا أصلية وشخصيات لا تُنسى وتحديات جماعية مشوّقة. مغامرتك القادمة تبدأ في Nexora Gaming."],
  explore: ["Explore games", "استكشف الألعاب"],
  signIn: ["Sign in", "تسجيل الدخول"],
  join: ["Create a free account", "أنشئ حسابًا مجانيًا"],
  menu: ["Menu", "القائمة"],
  close: ["Close", "إغلاق"],
  skip: ["Skip to content", "انتقل إلى المحتوى"],
  soon: ["Coming soon", "قريبًا"],
  open: ["Open now", "متاحة الآن"],
  play: ["Play", "العب"],
  more: ["Learn more", "اعرف المزيد"],
  meet: ["Meet the game", "تعرّف على اللعبة"],
  ask: ["What are you in the mood to play today?", "ما الذي تودّ لعبه اليوم؟"],
  askShort: ["Ask LUX", "اسأل لوكس"],
  type: ["Or tell LUX in your own words", "أو أخبر لوكس بكلماتك"],
  send: ["Ask", "اسأل"],
  none: ["I did not catch that. Pick a mood, or name a game.", "لم أفهم ذلك. اختر مزاجًا أو اذكر اسم لعبة."],
  found: ["{g} is a good choice.", "{g} اختيار موفّق."],
  rules: ["LUX answers from the game catalogue with fixed rules. No AI service is used.", "يجيب لوكس من قائمة الألعاب وفق قواعد ثابتة، دون أي خدمة ذكاء اصطناعي."],
  featured: ["Playable today", "متاحة اليوم"],
  library: ["The game library", "مكتبة الألعاب"],
  search: ["Search games", "ابحث عن لعبة"],
  empty: ["No game matches. Try another word or category.", "لا توجد لعبة مطابقة. جرّب كلمة أو فئة أخرى."],
  originals: ["Nexora Originals", "أعمال Nexora الأصلية"],
  characters: ["Meet the characters", "تعرّف على الشخصيات"],
  abilities: ["Abilities", "القدرات"],
  hosts: ["Hosts", "يستضيف"],
  how: ["How it works", "كيف تلعب"],
  multi: ["Better with a rival", "المنافسة أجمل"],
  multiLead: ["Meet someone new in a public room, or open your own and send the code to your friends. Everyone gets the same board, and the server keeps the score.", "قابل منافسًا جديدًا في غرفة عامة، أو افتح غرفتك وأرسل الرمز إلى أصدقائك. يحصل الجميع على اللوحة نفسها، والخادم يحسب النتيجة."],
  plans: ["Membership", "العضوية"],
  plansLead: ["Every game is free. Paid plans add comfort and looks.", "كل الألعاب مجانية. تضيف الخطط المدفوعة الراحة والمظاهر."],
  free: ["Free", "مجاني"],
  month: ["a month", "شهريًا"],
  sandbox: ["Test mode: no payment is taken and no card is asked for.", "وضع تجريبي: لا يُسحب أي مبلغ ولا تُطلب بطاقة."],
  upcoming: ["On the way", "في الطريق"],
  about: ["About Nexora Gaming", "عن Nexora Gaming"],
  aboutText: ["Nexora Gaming is made by Hush Lush Technologies. We build games for the browser: quick to start, fair to everyone and free to play. No wagering, no cash prizes, nothing to buy to compete.", "Nexora Gaming من إنتاج Hush Lush Technologies. نصنع ألعابًا للمتصفح: سريعة البدء، وعادلة للجميع، ومجانية. لا رهانات ولا جوائز نقدية ولا شيء تشتريه للمنافسة."],
  faq: ["Questions and answers", "أسئلة وأجوبة"],
  last: ["Your Next Adventure Starts Here.", "مغامرتك القادمة تبدأ هنا."],
  shots: ["From the game", "من داخل اللعبة"],
  level: ["Difficulty", "المستوى"],
  devices: ["Plays on", "تعمل على"],
  devicesText: ["Phone, tablet and computer, in the browser", "الهاتف والجهاز اللوحي والكمبيوتر، من المتصفح"],
  freePlay: ["Free to play. No wagering and no cash prizes.", "اللعب مجاني، دون رهانات أو جوائز نقدية."],
  turn: ["Drag to turn", "اسحب للتدوير"],
  story: ["The story", "القصة"],
  rulesTitle: ["The rules", "القواعد"],
  related: ["You may also like", "قد يعجبك أيضًا"],
  host: ["Your host", "مضيفك"],
  enter: ["Enter the Arena", "ادخل الأرينا"],
  joinShort: ["Join free", "انضم مجانًا"],
  hint: ["Scroll to walk in", "مرّر للأسفل وادخل"],
  team: ["The team is waiting.", "الفريق في انتظارك."],
  hold: ["Pause motion", "أوقف الحركة"],
  go: ["Play motion", "شغّل الحركة"],
  originalsLead: ["Worlds of our own making.", "عوالم من ابتكارنا."],
  originalsDev: ["Worlds of our own making. All of them are in development.", "عوالم من ابتكارنا، وكلها قيد التطوير."],
  shotsNote: ["Real screens from the current version.", "لقطات حقيقية من الإصدار الحالي."],
  signFirst: ["You sign in first, then this game opens. Without an account you can practise.", "سجّل الدخول أولًا، ثم تُفتح هذه اللعبة. ويمكنك التدرّب دون حساب."],
  guest: ["Practise as a guest", "تدرّب كضيف"],
  seePlans: ["See the plans", "اعرض الخطط"],
  choose: ["See {p}", "عرض {p}"],
  aed: ["AED {n}", "{n} د.إ"],
  modes: ["Ways to play", "طرق اللعب"],
  solo: ["Alone, against a house opponent or the clock", "وحدك، ضد خصم آلي أو ضد الوقت"],
  multiplayer: ["Live, against other players", "مباشرة ضد لاعبين آخرين"],
  notBuilt: ["This game is not open yet. The picture shows the idea, not the finished game.", "هذه اللعبة غير متاحة بعد. الصورة تعرض الفكرة، لا اللعبة النهائية."],
  keyArt: ["The picture is key art, not a screenshot.", "الصورة عمل فني، وليست لقطة من اللعبة."],
  allGames: ["All games", "كل الألعاب"],
  fair: ["Free to play. The server checks every score.", "اللعب مجاني، والخادم يتحقق من كل نتيجة."],
  easy: ["Easy", "سهل"], medium: ["Medium", "متوسط"], hard: ["Hard", "صعب"],
  wave: ["Wave", "تلويح"], walk: ["Walk", "مشي"], cheer: ["Cheer", "احتفال"],
  teamTitle: ["The whole team", "الفريق كله"],
  help: ["Help and contact", "المساعدة والتواصل"],
  helpLead: ["Nothing here answers it? Write to us.", "لم تجد الإجابة هنا؟ اكتب لنا."],
  away: ["The games cannot be loaded right now. Try again in a moment.", "تعذّر تحميل الألعاب الآن. حاول مرة أخرى بعد قليل."],
  retry: ["Try again", "حاول مرة أخرى"],
  lost: ["This page took a wrong turn.", "ضلّت هذه الصفحة طريقها."],
} as const satisfies Record<string, Pair>;
/** Header and drawer. */
export const NAV: { href: string; t: Pair }[] = [
  { href: "/", t: ["Home", "الرئيسية"] }, { href: "/games", t: ["Games", "الألعاب"] }, { href: "/#originals", t: ["Nexora Originals", "أعمال Nexora الأصلية"] }, { href: "/characters", t: ["Characters", "الشخصيات"] },
  { href: "/#how", t: ["How to play", "طريقة اللعب"] }, { href: "/#membership", t: ["Membership", "العضوية"] }, { href: "/about", t: ["About us", "من نحن"] },
];
export const FOOT: { href: string; t: Pair }[] = [
  { href: "/games", t: ["Games", "الألعاب"] }, { href: "/characters", t: ["Characters", "الشخصيات"] }, { href: "/about", t: ["About us", "من نحن"] }, { href: "/help", t: ["Help and contact", "المساعدة والتواصل"] }, { href: "/page/responsible-gaming", t: ["Play well", "العب بتوازن"] },
  { href: "/legal/terms", t: ["Terms", "الشروط"] }, { href: "/legal/privacy", t: ["Privacy", "الخصوصية"] }, { href: "/legal/subscriptions", t: ["Subscription terms", "شروط الاشتراك"] },
];
