import fs from 'fs';
import path from 'path';

// Category 1: MOVIES (100 prompts)
const moviesList = [
  "Nairobi Half Life", "Rafiki", "Softie", "The First Grader", "Watu Wote", 
  "Disconnect", "Sincerely Daisy", "Subira", "Captain of Nakara", "Supa Modo",
  "Country Queen", "Titanic", "Avatar", "Inception", "The Matrix", 
  "Black Panther", "The Lion King", "Gladiator", "Spirited Away", "Jurassic Park",
  "The Godfather", "Pulp Fiction", "The Dark Knight", "Forrest Gump", "Star Wars",
  "The Avengers", "Iron Man", "Spider-Man", "Thor", "Captain America",
  "Black Widow", "Doctor Strange", "Black Panther: Wakanda Forever", "Encounter", "Shrek",
  "Toy Story", "Finding Nemo", "The Incredibles", "Frozen", "Moana",
  "Coco", "Monsters Inc.", "Cars", "Ratatouille", "Wall-E",
  "Up", "Inside Out", "Zootopia", "Tangled", "Brave",
  "The Little Mermaid", "Beauty and the Beast", "Aladdin", "Mulan", "Pocahontas",
  "Cinderella", "Sleeping Beauty", "Snow White", "Tarzan", "Hercules",
  "The Hunchback of Notre Dame", "The Jungle Book", "Dumbo", "Bambi", "Pinocchio",
  "Home Alone", "Jumanji", "Harry Potter", "The Lord of the Rings", "The Hobbit",
  "Pirates of the Caribbean", "National Treasure", "Indiana Jones", "Mission: Impossible", "Fast & Furious",
  "John Wick", "Die Hard", "Lethal Weapon", "Rush Hour", "Men in Black",
  "Ghostbusters", "Back to the Future", "The Terminator", "RoboCop", "Predator",
  "Alien", "The Silence of the Lambs", "The Shining", "Psycho", "Jaws",
  "Halloween", "Scream", "A Nightmare on Elm Street", "Friday the 13th", "The Exorcist",
  "The Conjuring", "Insidious", "Paranormal Activity", "Get Out", "A Quiet Place"
];

// Category 2: SHENG (100 prompts)
const shengList = [
  "Lamba Lolo", "Mbogi Genje", "Kudunda", "Luku Safi", "Kusalimia Watu",
  "Form Ni Gani", "Kutesa Sherehe", "Kufa Na Mtu", "Piga Sherehe", "Me Niko Rieng",
  "Wadhii Wangu", "Mbwembwe Mingi", "Moti Mpya", "Mbwakni Sana", "Tenje Yangu",
  "Kutengeneza Runda", "Kuingia Baridi", "Kusunda Doh", "Kumada Kazi", "Kuhanya",
  "Kuchora Form", "Kuseti Mbogi", "Kugotea Wasee", "Kunyanya Bahati", "Kukata Maji",
  "Kukula Uroda", "Kupiga Raundi", "Kuspin Kazi", "Kucheza Chini", "Kuweka Stori",
  "Kusomea Watu", "Kufungua Boot", "Kupenya Trafiki", "Kujaza Mapik", "Kuseti Shughuli",
  "Kumada Mzinga", "Kushika Rada", "Kugusa Chini", "Kusuka Mipango", "Kupiga Shughuli",
  "Kusorora Wasee", "Kuhama Base", "Kufunga Ndoa", "Kuingia Mat", "Kupiga Chereko",
  "Kukula Kuku", "Kucheza Riba", "Kuseti Luku", "Kunyuria", "Kushikisha",
  "Kuseti Mistari", "Kusunda Chakula", "Kukata Ringi", "Kupiga Kope", "Kunywa Chai",
  "Kuingia Line", "Kufungua Duka", "Kusanya Wasee", "Kuvuta Upepo", "Kukula Hewa",
  "Kupiga Domo", "Kugusa Bahati", "Kuseti Bamba", "Kukata Nywele", "Kuingia Mtini",
  "Kushika Hanger", "Kuseti System", "Kunyonga Luku", "Kukata Keki", "Kusunda Mzigo",
  "Kupiga Nduru", "Kucheza Pesa", "Kuseti Chapa", "Kunywa Soda", "Kusunda Simu",
  "Kugotea Buda", "Kuseti Ngoma", "Kukata Rufaa", "Kuingia Box", "Kupiga Picha",
  "Kukula Sherehe", "Kuseti Show", "Kukata Kamba", "Kuvunja Mfupa", "Kusunda Maziwa",
  "Kupiga Mswaki", "Kucheza Gitaa", "Kuseti Mtambo", "Kunywa Maji", "Kusunda Nguo",
  "Kugotea Madha", "Kuseti Taa", "Kukata Dawa", "Kuingia Barabara", "Kupiga Soga",
  "Kukula Matunda", "Kuseti Mezani", "Kukata Mti", "Kuvunja Kikombe", "Kusunda Viatu"
];

// Category 3: ACTIONS (100 prompts)
const actionsList = [
  "Drinking a cold Tusker", "Boarding a speeding Nganya matatu", "Bargaining with a hawker at Gikomba", "Running from county askaris / kanjo", "Roasting nyama choma",
  "Chewing miraa / muguka", "Carrying a heavy kiondo bag", "Taking a selfie at KICC", "Dancing to Mugithi", "Paying with M-Pesa",
  "Stuck in Nairobi traffic", "Driving a boda boda in the rain", "Eating hot ugali with sukuma wiki", "Sweeping the floor with a broom", "Washing clothes in a basin",
  "Haggling for a fare with a matatu conductor", "Pound/making fufu or ugali", "Braiding someone's hair", "Playing checkers/dara under a tree", "Drinking chai in the morning",
  "Taking a shot of local gin", "Escaping a boda boda ticket", "Running to catch a matatu", "Walking through downtown Nairobi", "Buying smokie pasua at a trolley",
  "Frying samosas on the street", "Buying mutura in the evening", "Getting a haircut at a local barber", "Washing a dusty car", "Milking a cow in the shamba",
  "Plucking tea leaves in Limuru", "Harvesting maize on a farm", "Digging with a jembe", "Fetching water in a yellow jerrycan", "Carrying a sack of potatoes",
  "Cooking chapati on a tawa", "Boiling githeri in a sufuria", "Making a cup of Dawa tea", "Shaking hands with an elder", "Carrying a baby on the back with a shuka",
  "Buying second-hand clothes at Toi Market", "Telling a long story with hands", "Dancing to a local Gengetone song", "Playing football with a homemade ball", "Singing in a church choir",
  "Preaching inside a public bus", "Selling sweets in a traffic jam", "Riding a bicycle uphill", "Chasing a chicken around the compound", "Slaughtering a goat for a party",
  "Stretching before a marathon run", "Cheering for Harambee Stars", "Taking a call on a noisy street", "Buying fish at Kisumu market", "Rowing a boat on Lake Victoria",
  "Feeding safari ostriches", "Taking photos of a lion on safari", "Walking through Maasai Mara", "Buying carvings at Curio market", "Ironing clothes with a charcoal iron",
  "Light up a jiko stove", "Sweeping dust from the doorstep", "Walking in high heels on muddy roads", "Blowing a loud vuvuzela", "Tying a headscarf / duku",
  "Looking for lost keys in a dark room", "Counting a stack of shillings", "Opening a bottle with a key", "Eating sugarcane with teeth", "Drinking coconut water at the coast",
  "Swimming in the Indian Ocean", "Sunbathing on Diani beach", "Hiking up Mt. Kenya", "Crossing a suspension bridge", "Buying credit from a scratch card",
  "Sending a message on a slow network", "Playing the Nyatiti instrument", "Playing the drum during a dance", "Walking in a safari park", "Watching the sunset over the Rift Valley",
  "Chasing monkeys away from crops", "Selling roasted maize on the roadside", "Pasting posters on a wall", "Climbing a coconut tree", "Carrying firewood on the head",
  "Washing windows on a skyscraper", "Tuning a guitar", "Tying shoelaces", "Directing traffic at a busy junction", "Pouring tea from a high distance",
  "Tasting spicy pilau", "Peeling a pile of potatoes", "Feeding local goats", "Fixing a punctured tire", "Drinking milk straight from a gourd"
];

// Category 4: OBJECTS (100 prompts)
const objectsList = [
  "Matatu", "Maasai Shuka", "Boda Boda / Nduthi", "Sukuma Wiki", "Tusker Bottle",
  "Jiko Stove", "Kiondo Basket", "Maasai Sandals", "Safari Boots", "Nyama Choma Grill",
  "Sufuria Pot", "Jembe Hoe", "Safaricom Airtime Card", "Vuvuzela", "Jerrycan of Water",
  "M-Pesa Shop Banner", "Mutura Grill", "Smokie Pasua Trolley", "Chapati Rolling Pin", "KICC Tower",
  "Kenyatta University Bus", "Maasai Spear", "Calabash Gourd", "Mekko Gas Cylinder", "Charcoal Iron",
  "Wooden Cooking Spoon", "Handmade Football", "Crate of Soda", "Yellow Handcart / Mkokoteni", "Maasai Shield",
  "Bicycle with Milk Cans", "Tea Picking Basket", "Coffee Beans Sack", "Panga Machete", "Boda Boda Helmet",
  "Matatu Horn", "Sheng Dictionary", "Safari Hat", "Dawa Cocktail Glass", "Ugali Cooking Stick",
  "Jerrycan of Milk", "Wooden Stool", "Maasai Bead Necklace", "Maasai Bead Bracelet", "Maasai Walking Stick",
  "Maasai Club / Rungu", "Clay Pot", "Maasai Shuka Blanket", "Traditional Shield", "Safari Binoculars",
  "Safari Car", "Lake Victoria Boat", "Coconut Shell Cup", "Fishing Net", "Sugar Cane Stick",
  "Mango Basket", "Banana Bunch", "Avocado Sack", "Macadamia Nut Sheller", "Cashew Nut Packet",
  "Street Samosa Tray", "Street Sweet Box", "Kerosene Lamp", "Flashlight / Tochi", "Umbrella",
  "Muddy Safari Boots", "Raincoat", "Leather Sandals", "Maasai Bead Earring", "Maasai Bead Headband",
  "Mugithi Acoustic Guitar", "Church Drum", "Nyatiti", "Adungu Harp", "Kayamba Shaker",
  "Vuvuzela Horn", "Harambee Stars Jersey", "Kenya Flag Badge", "Safaricom Sim Card", "M-Pesa Ledger Book",
  "Boda Boda Key", "Jerrycan of Paraffin", "Sufuria Lid", "Metal Sufuria Rack", "Kiondo Handbag",
  "Shopping Net Bag", "Maasai Curio Carving", "Ebony Wood Carving", "Soapstone Animal", "Kisii Stone Carving",
  "Maasai Leather Shield", "Safari Camping Tent", "Safari Sleeping Bag", "Safari Water Bottle", "Maasai Bead Belt",
  "Tusker Cider Can", "Tusker Lite Bottle", "White Cap Bottle", "Guinness Bottle", "Local Gin Sachet",
  "Mutura Knife", "Safari Boots Laces", "Water Pump", "Kerosene Stove", "Wheelbarrow"
];

// Combine into final list
const charadesPrompts: any[] = [];

moviesList.forEach(text => {
  charadesPrompts.push({ category: "MOVIES", text });
});

shengList.forEach(text => {
  charadesPrompts.push({ category: "SHENG", text });
});

actionsList.forEach(text => {
  charadesPrompts.push({ category: "ACTIONS", text });
});

objectsList.forEach(text => {
  charadesPrompts.push({ category: "OBJECTS", text });
});

console.log(`Generated ${charadesPrompts.length} Charades prompts.`);

// Write to charades.json
const destPath = path.join(process.cwd(), 'charades.json');
fs.writeFileSync(destPath, JSON.stringify(charadesPrompts, null, 2), 'utf-8');
console.log(`Successfully wrote charades.json to ${destPath}`);
