# PantryShare

PantryShare helps neighbors use groceries they already have and share extra ingredients or cooked meals. My Kitchen tracks food and use-by estimates. The leftovers dashboard lets people post food and save picks on their device.

## First visit

The welcome screen explains PantryShare in one sentence. First-time visitors then see a short setup screen for a name, food preferences, and allergens; they may skip it. The profile can be edited later from the header. Returning users go straight to the listings. **About PantryShare** in Nearby food and My Kitchen reopens the welcome screen.

## Why the welcome starts with sharing

Students can open PantryShare with food to give away or while looking for something to eat. The welcome names both uses and leads to the listings after setup, where both actions are available.

The initial research included a campus sharing study that identified pickup access and trust as barriers, a U.S. survey of young adults’ food-saving habits, and Google’s APM guidance on choosing a user need and weighing trade-offs. Our proposed first-use check is to ask a student what PantryShare does and where they would go to find or offer food. [Campus sharing study](https://pure.coventry.ac.uk/ws/files/11039388/Consumer_food_waste_behaviour_in_universities.pdf) · [U.S. young-adult study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12538431/) · [Google APM guidance](https://www.google.com/about/careers/applications/stories/apm-application-process/)

## Run locally

This is an Expo / React Native app using Expo Router and TypeScript. With Node.js installed:

```bash
npm install
npm start
```

Open the Expo Go QR code on a phone, or press `w` for the browser. You can also run `npm run ios`, `npm run android`, or `npm run web`. Run `npm run typecheck` for a TypeScript check.

## AI recipes

The recipe screen uses the Week 9 starter's OpenRouter chat API pattern with the NVIDIA Nemotron model. Copy `.env.example` to `.env`, add your own OpenRouter key, and restart Expo:

```dotenv
EXPO_PUBLIC_OPENROUTER_API_KEY=your-openrouter-key
EXPO_PUBLIC_OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
```

The app shows a clear error if the key is missing, rejected, or rate limited. It sends the selected foods, food preferences, and allergens to OpenRouter only when **Generate AI recipes** is pressed. The `EXPO_PUBLIC_` key is bundled into the client app, so this configuration is for a class prototype; a production app would send requests through a backend. The model may change availability or pricing on OpenRouter.

The recipe screen also lets you search for a missing ingredient directly. When a generated recipe lacks an ingredient, the screen searches current listings for a matching name and offers **Reserve for pickup**. This uses the same local saved picks as **My picks** and does not reserve food for other people. Confirm pickup with the neighbor.

The allergy filter hides listings with a matching name, note, or declared allergen, and hides listings without allergen details while the filter is enabled. It cannot prove food is safe: declarations may be incomplete and cross-contact is not checked. Confirm ingredients directly before eating.

## Demo path

From **Nearby food**, tap **Share food** → enter a name, amount, future expiration date (`YYYY-MM-DD`), and pickup area → optionally choose a photo and add notes → tap **Post to leftovers** → see the new item at the top of the dashboard. Tap **Pick for pickup** on any available listing → open **My picks** to review it → tap the picked button again to remove it.

Three sample listings give the dashboard something to show immediately. They are labeled internally as sample data and remain available after a restart. New posts, profile settings, and My picks are saved on the device using AsyncStorage. Photos selected from the library are compressed and saved with the listing as a data URI, so large photos may hit device storage limits; the form reports a save error if that happens. This is a local prototype: listings and picks are **not** synced between users or uploaded to a server. Picking or reserving an item does not reserve it for others, and pickup arrangements are not implemented.

## Connections to SI 669 class work

- **`../669-Image-and-Camera-Tour`** informed the system photo-picker flow and handling a canceled selection. This prototype uses photo library selection, without adding a camera screen.
- **`../Week-10-Starter`** informed the Expo Router screen structure and AsyncStorage-backed saved state.
- **`../Week-6-starter`** informed the approach of keeping screen routes small and separating shared state from UI.

The files above are neighboring assignments in the `si669` directory. This project is its own app; it does not import their code at runtime.
