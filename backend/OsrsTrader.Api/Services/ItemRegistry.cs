namespace OsrsTrader.Api.Services;

public record OsrsItem(int Id, string Name, string Category);

public static class ItemRegistry
{
    public static readonly List<OsrsItem> Items =
    [
        // Runes & Supplies
        new(554,  "Fire rune",           "Runes"),
        new(555,  "Water rune",          "Runes"),
        new(556,  "Air rune",            "Runes"),
        new(557,  "Earth rune",          "Runes"),
        new(558,  "Mind rune",           "Runes"),
        new(559,  "Body rune",           "Runes"),
        new(560,  "Death rune",          "Runes"),
        new(561,  "Nature rune",         "Runes"),
        new(562,  "Chaos rune",          "Runes"),
        new(563,  "Law rune",            "Runes"),
        new(564,  "Cosmic rune",         "Runes"),
        new(565,  "Blood rune",          "Runes"),
        new(566,  "Soul rune",           "Runes"),
        new(9075, "Astral rune",         "Runes"),
        new(21880,"Wrath rune",          "Runes"),

        // Herbs & Potions
        new(207,  "Grimy ranarr weed",   "Herbs"),
        new(209,  "Grimy snapdragon",    "Herbs"),
        new(211,  "Grimy torstol",       "Herbs"),
        new(213,  "Grimy toadflax",      "Herbs"),
        new(215,  "Grimy kwuarm",        "Herbs"),
        new(217,  "Grimy cadantine",     "Herbs"),
        new(219,  "Grimy lantadyme",     "Herbs"),
        new(221,  "Grimy dwarf weed",    "Herbs"),
        new(2440, "Prayer potion(4)",    "Potions"),
        new(2444, "Super restore(4)",    "Potions"),
        new(2436, "Super attack(4)",     "Potions"),
        new(2438, "Super strength(4)",   "Potions"),
        new(2442, "Super defence(4)",    "Potions"),
        new(3024, "Saradomin brew(4)",   "Potions"),
        new(22461,"Stamina potion(4)",   "Potions"),
        new(12695,"Super Combat(4)",     "Potions"),

        // Ores & Bars
        new(436,  "Coal",                "Ores"),
        new(438,  "Iron ore",            "Ores"),
        new(440,  "Silver ore",          "Ores"),
        new(442,  "Gold ore",            "Ores"),
        new(444,  "Mithril ore",         "Ores"),
        new(447,  "Adamantite ore",      "Ores"),
        new(449,  "Runite ore",          "Ores"),
        new(21347,"Amethyst",            "Ores"),
        new(453,  "Iron bar",            "Bars"),
        new(2355, "Steel bar",           "Bars"),
        new(2357, "Gold bar",            "Bars"),
        new(2359, "Mithril bar",         "Bars"),
        new(2361, "Adamantite bar",      "Bars"),
        new(2363, "Runite bar",          "Bars"),
        new(22780,"Dragon bar",          "Bars"),

        // Logs & Planks
        new(1511, "Teak logs",           "Logs"),
        new(1521, "Mahogany logs",       "Logs"),
        new(1519, "Yew logs",            "Logs"),
        new(1515, "Magic logs",          "Logs"),
        new(6333, "Blisterwood logs",    "Logs"),
        new(8780, "Teak plank",          "Planks"),
        new(8782, "Mahogany plank",      "Planks"),
        new(960,  "Oak plank",           "Planks"),
        new(962,  "Teak plank",          "Planks"),

        // Food & Fish
        new(361,  "Lobster",             "Food"),
        new(373,  "Swordfish",           "Food"),
        new(385,  "Shark",               "Food"),
        new(391,  "Manta ray",           "Food"),
        new(3144, "Monkfish",            "Food"),
        new(15272,"Dark crab",           "Food"),
        new(22833,"Anglerfish",          "Food"),
        new(13441,"Raw karambwan",       "Food"),

        // High-Value Gear
        new(11832, "Bandos chestplate",  "Gear"),
        new(11834, "Bandos tassets",     "Gear"),
        new(11826, "Armadyl helmet", "Gear"),
        new(11828, "Armadyl chestplate", "Gear"),
        new(11830, "Armadyl chainskirt", "Gear"),
        new(11785, "Armadyl crossbow",   "Gear"),
        new(4151,  "Abyssal whip",       "Gear"),
        new(13576, "Abyssal dagger",     "Gear"),
        new(12006, "Abyssal bludgeon",   "Gear"),
        new(12899, "Twisted bow",        "Gear"),
        new(20997, "Scythe of vitur",    "Gear"),
        new(21012, "Sanguinesti staff",  "Gear"),
        new(22325, "Tumeken's shadow",   "Gear"),
        new(24422, "Osmumten's fang",    "Gear"),
        new(27235, "Ursine chainmace",   "Gear"),
        new(22006, "Dragon hunter lance","Gear"),
        new(21000, "Ghrazi rapier",      "Gear"),
        new(12924, "Ancestral robe top", "Gear"),
        new(12926, "Ancestral robe bottom","Gear"),
        new(22109, "Inquisitor's mace",  "Gear"),
        new(13235, "Dragon claws",       "Gear"),
        new(11785, "Toxic blowpipe",     "Gear"),

        // Skilling Tools & Seeds
        new(5295,  "Ranarr seed",        "Seeds"),
        new(5300,  "Snapdragon seed",    "Seeds"),
        new(5304,  "Torstol seed",       "Seeds"),
        new(22879, "Celastrus seed",     "Seeds"),
        new(22877, "Dragonfruit seed",   "Seeds"),
        new(5316,  "Magic seed",         "Seeds"),
        new(5312,  "Palm tree seed",     "Seeds"),
        new(22869, "Redwood tree seed",  "Seeds"),
        new(11920, "Dragon pickaxe",     "Tools"),
        new(23677, "Crystal pickaxe",    "Tools"),
        new(13243, "Infernal pickaxe",   "Tools"),
        new(6739, "Dragon axe",         "Tools"),
        new(6586,  "Amulet of fury",     "Gear"),
        new(19553, "Amulet of torture",  "Gear"),
        new(19547, "Necklace of anguish","Gear"),
        new(19547, "Tormented bracelet", "Gear"),
        new(13237, "Pegasian boots",     "Gear"),
        new(13239, "Primordial boots",   "Gear"),
        new(13235, "Eternal boots",      "Gear"),
        new(12929, "Serpentine helm",    "Gear"),
        new(21006, "Kodai wand",         "Gear"),
    ];

    public static readonly HashSet<int> ItemIds = Items.Select(i => i.Id).ToHashSet();
    public static readonly Dictionary<int, OsrsItem> ById = Items.DistinctBy(i => i.Id).ToDictionary(i => i.Id);
}
