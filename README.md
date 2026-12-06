# PantryShare

PantryShare helps neighbors use groceries they already have and share extra ingredients or cooked meals. My Kitchen tracks food and use-by estimates. The leftovers dashboard lets people post food and save picks on their device.

## First visit

The welcome screen explains PantryShare in one sentence. **Browse nearby food** opens the local listings, where **Share food** lets someone offer extra groceries or meals. Returning users go straight to the listings. **About PantryShare** in Nearby food and My Kitchen reopens the welcome screen.

## Why the welcome starts with sharing

Students can open PantryShare with food to give away or while looking for something to eat. The welcome names both uses and sends everyone directly to the listings, where both actions are available. The recipe generator on this branch is still a teammate integration point.

The initial research included a campus sharing study that identified pickup access and trust as barriers, a U.S. survey of young adults’ food-saving habits, and Google’s APM guidance on choosing a user need and weighing trade-offs. Our proposed first-use check is to ask a student what PantryShare does and where they would go to find or offer food. [Campus sharing study](https://pure.coventry.ac.uk/ws/files/11039388/Consumer_food_waste_behaviour_in_universities.pdf) · [U.S. young-adult study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12538431/) · [Google APM guidance](https://www.google.com/about/careers/applications/stories/apm-application-process/)

## Run locally

This is an Expo / React Native app using Expo Router and TypeScript. With Node.js installed:

```bash
npm install
npm start
```

Open the Expo Go QR code on a phone, or press `w` for the browser. You can also run `npm run ios`, `npm run android`, or `npm run web`. Run `npm run typecheck` for a TypeScript check.

## Demo path

From **Nearby food**, tap **Share food** → enter a name, amount, future expiration date (`YYYY-MM-DD`), and pickup area → optionally choose a photo and add notes → tap **Post to leftovers** → see the new item at the top of the dashboard. Tap **Pick for pickup** on any available listing → open **My picks** to review it → tap the picked button again to remove it.

Three sample listings give the dashboard something to show immediately. They are labeled internally as sample data and remain available after a restart. New posts and My picks are saved on the device using AsyncStorage. Photos selected from the library are compressed and saved with the listing as a data URI, so large photos may hit device storage limits; the form reports a save error if that happens. This is a local prototype: listings and picks are **not** synced between users or uploaded to a server. Picking an item does not reserve it for others, and pickup arrangements are not implemented.

## Connections to SI 669 class work

- **`../669-Image-and-Camera-Tour`** informed the system photo-picker flow and handling a canceled selection. This prototype uses photo library selection, without adding a camera screen.
- **`../Week-10-Starter`** informed the Expo Router screen structure and AsyncStorage-backed saved state.
- **`../Week-6-starter`** informed the approach of keeping screen routes small and separating shared state from UI.

The files above are neighboring assignments in the `si669` directory. This project is its own app; it does not import their code at runtime.
