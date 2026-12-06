# PantryShare

PantryShare is an Expo / React Native app built with Expo Router and TypeScript for tracking food at home, finding recipe ideas, and sharing extra groceries or meals with neighbors. It is a local prototype: community listings and pickups are visible only on the device where they were created.

## Run locally

Install Node.js, then run:

```bash
npm install
npm start
```

Scan the Expo QR code with Expo Go, or press `w` to open the web app. You can also run `npm run ios`, `npm run android`, or `npm run web`. The camera barcode scanner needs camera permission and a supported device; barcode numbers can also be entered by hand.

AI recipe generation is optional. To enable it, create a `.env` file in the project root with your own OpenRouter API key, then restart Expo:

```dotenv
EXPO_PUBLIC_OPENROUTER_API_KEY=your-openrouter-key
EXPO_PUBLIC_OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
```

The model setting is optional; the value above is the app's default. OpenRouter model access, availability, and pricing can change. The `EXPO_PUBLIC_` key is bundled into the client app, so this setup is suitable only for a class prototype. A deployed app would keep the key on a server.

## Explore the app

1. On first launch, read the welcome screen and save or skip the optional profile setup. Returning users open directly on **Nearby food**. Use **Profile** to edit your name, food preferences, allergens, and allergy filter.
2. Browse the three sample listings in **Nearby food**. Filter by category, tap **Add to pickups**, then open **My pickups** to choose a meetup point (Maple Library, Riverside Market, or Campus Union) and send the request. A neighbor's confirmation is simulated after a few seconds; once you collect the food, slide to complete and it moves into **My Kitchen**. To post your own listing, tap **Share food**, enter an amount, use-by date, pickup area, and optional photo, notes, and known allergens.
3. Open the **My Kitchen** tab. It starts with sample food grouped by use-by urgency and can be filtered by fridge, freezer, or pantry. Tap **Add food** to enter an item; the app suggests a food type, storage location, and use-by estimate that you can change. Tap **Scan barcode** to scan or type a code, then review the prefilled Add food form. **Scan receipt** lets you take or choose a receipt photo (or use a built-in sample receipt), review the items it finds, and add the ones you want; the photo is sent to OpenRouter to be read and is not saved (set `EXPO_PUBLIC_OPENROUTER_VISION_MODEL` to override the model).
4. From a kitchen item, tap **Share** to choose an amount and pickup area, review the confirmation, and add it to Nearby food. You can also tap **Cook**, or **Cook these + neighbors' food** on the urgent-food card, to bring your food and eligible nearby listings to **Recipe ideas**.
5. On **Recipe ideas**, tick the kitchen items and nearby listings you want to use, then generate one or two AI recipes, search listings for an ingredient, or use a suggested missing ingredient to find a nearby listing. **Add to pickups** puts a listing in the same **My pickups** cart; it does not hold food for anyone else.

## Data and external services

- Profile, kitchen items, listings, and pickups are saved with AsyncStorage on this device. The initial kitchen and three sample listings make the demo usable immediately. Posts and pickups do not sync between devices or users, and neighbor confirmations are simulated, so confirm real availability and pickup directly with the neighbor.
- Barcode lookup checks two built-in demo codes (`0000000000017` for black beans and `0000000000024` for crushed tomatoes) first, then queries [Open Food Facts](https://world.openfoodfacts.org/) for product name and quantity. If a product is missing or lookup fails, the Add food form opens for manual entry. Shelf-life estimates are approximate, based on USDA FoodKeeper guidance; check package labels and food condition.
- **Generate AI recipes** sends the available food names, amounts, sources, profile food preferences, and allergens to OpenRouter when pressed. The app checks returned recipes against profile allergens, but AI output can be inaccurate. Check all ingredients before cooking.
- When the allergy filter is enabled, Nearby food hides listings whose name, notes, or declared allergens match your allergens, as well as listings without allergen details. Recipe ingredients are filtered too. These checks cannot detect undeclared ingredients or cross-contact; confirm food safety directly.
- Listing photos selected from the photo library are compressed and stored as data URIs with the local listing. Large photos may exceed device storage limits; the app reports a save error if that happens.
- Receipt photos are sent to OpenRouter only when you take or choose a photo on **Scan receipt**. PantryShare does not store the photo, and the sample receipt works offline.

## Checks

```bash
npm run typecheck
npm test
```

## Project context

This project draws on a [campus food-sharing study](https://pure.coventry.ac.uk/ws/files/11039388/Consumer_food_waste_behaviour_in_universities.pdf) about pickup access and trust, a [U.S. study of young adults' food-saving habits](https://pmc.ncbi.nlm.nih.gov/articles/PMC12538431/), and [Google's APM guidance](https://www.google.com/about/careers/applications/stories/apm-application-process/) on prioritizing user needs. A useful first-visit check is to ask a student what PantryShare does and where they would find or offer food.

The photo picker, Expo Router structure, and local state patterns were informed by neighboring SI 669 assignments (`../669-Image-and-Camera-Tour`, `../Week-10-Starter`, and `../Week-6-starter`). PantryShare does not import their code at runtime.
