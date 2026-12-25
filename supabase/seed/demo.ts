/**
 * DEMO DATA for local development. Every row belongs to a profile flagged is_demo, and the interface labels it.
 * These sign-ins exist only on a local database: the API refuses to load this file's accounts in production.
 */
export const demoAccounts: { email: string; password: string; username: string; name: string; country: string; label: string; staff: boolean; role?: string; plan?: "plus" | "elite"; avatar: string }[] = [
  { email: "admin@lush.test", password: "LushDemo2026", username: "arena_admin", name: "Arena Admin", country: "AE", label: "Super Admin", staff: true, role: "super_admin", avatar: "crest-06" },
  { email: "support@lush.test", password: "LushDemo2026", username: "arena_support", name: "Arena Support", country: "AE", label: "Support Executive", staff: true, role: "support_executive", avatar: "crest-05" },
  { email: "finance@lush.test", password: "LushDemo2026", username: "arena_finance", name: "Arena Finance", country: "AE", label: "Finance Manager", staff: true, role: "finance_manager", avatar: "crest-04" },
  { email: "auditor@lush.test", password: "LushDemo2026", username: "arena_auditor", name: "Arena Auditor", country: "AE", label: "Auditor (read only)", staff: true, role: "auditor", avatar: "crest-03" },
  { email: "player1@lush.test", password: "LushDemo2026", username: "noor_plays", name: "Noor", country: "AE", label: "Player, Free plan", staff: false, avatar: "crest-01" },
  { email: "player2@lush.test", password: "LushDemo2026", username: "zayd_vex", name: "Zayd", country: "SA", label: "Player, Plus plan", staff: false, plan: "plus", avatar: "crest-09" },
  { email: "player3@lush.test", password: "LushDemo2026", username: "mira_gold", name: "Mira", country: "IN", label: "Player, Elite plan", staff: false, plan: "elite", avatar: "crest-11" },
];
export const demoNames = ["Layla", "Omar", "Aisha", "Yusuf", "Hana", "Rayan", "Salma", "Khalid", "Dina", "Tariq", "Maha", "Faris", "Lina", "Sami", "Reem", "Adam", "Priya", "Arjun", "Kavya", "Rohan", "Ananya", "Vikram", "Zara", "Bilal", "Sana", "Hamza", "Maya", "Leo", "Grace", "Noah", "Ella", "Marco", "Jasmine", "Kai", "Amira", "Idris", "Nadia", "Theo", "Farah", "Jonas", "Rosa", "Malik", "Yara", "Ivan", "Tala", "Emre", "Lea", "Zain"];
export const demoCountries = ["AE", "AE", "AE", "SA", "SA", "IN", "IN", "PK", "EG", "QA", "KW", "GB", "PH", "JO", "US", "MA"];
export const demoScores: Record<string, [number, number]> = { "xo-clash": [80, 330], "memory-clash": [450, 2300], "reflex-battle": [3200, 10400], "tower-clash": [260, 1500], "basket-clash": [8, 64], "block-battle": [220, 5200] };
export const demoTickets: [string, string, string, string, string][] = [
  ["game_result", "high", "My Basket Clash score looks too low", "I counted 24 points but the result says 21. Can you check the match?", "open"],
  ["technical", "normal", "Sound continues after leaving a game", "On my tablet I still hear something after closing Tower Clash.", "open"],
  ["account", "normal", "Change my country", "I moved from Egypt to the UAE last month. How do I update my profile?", "resolved"],
  ["subscription", "high", "Downgrade from Elite to Plus", "Will I keep Elite until the end of the month if I downgrade today?", "waiting_player"],
  ["feedback", "low", "Please add a left-handed layout", "Block Battle buttons on mobile would be easier on the other side.", "open"],
];
export const demoExpenses: [string, string, number][] = [["hosting", "Cloud hosting and database", 2400], ["staff", "Contract game artist", 9000], ["marketing", "Launch campaign tests", 3200], ["support", "Help desk software", 450], ["licensing", "Fonts and audio licences", 380], ["other", "Accounting services", 900]];
