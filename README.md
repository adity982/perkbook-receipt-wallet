# Perkbook

An offline-first receipt wallet for Android, iOS, and web. Capture or choose a receipt image, enter the purchase details, see monthly spending by category, catch likely duplicate entries, and export a CSV ledger. Records stay on the user's device. A clearly marked sample record makes the demo easy to explore.

**Live web demo:** https://adity982.github.io/perkbook-receipt-wallet/

See the [privacy notice](PRIVACY.md) and [store release preparation](STORE_RELEASE.md).

## Run

```sh
npm ci
npm run start
```

Use Expo Go on an Android or iOS device, or run `npm run web`. A camera requires a physical device or a browser with camera access. `npm run typecheck`, `npm test`, and `npm run build:web` verify the project.

## What is implemented

- Android/iOS photo capture through Expo ImagePicker, with a gallery fallback
- Receipt details with amount and date validation
- Device-local persistence through AsyncStorage and permanent native photo copies
- Monthly spending summary and category breakdown
- Duplicate detection for exact merchant/date/amount matches
- Receipt list, deletion, and CSV export
- Loading, empty, permission, validation, and storage error states
- Accessible button labels and responsive web preview

## Scope and data

This is a functional **pilot**, not a live merchant rewards service. It does not perform OCR, verify merchant receipts, issue rewards, synchronize accounts, or back up data to a server. Browser storage has limited capacity and can be cleared by the user. Receipts and images may contain personal information; do not use real sensitive receipts in a shared demo. No data is sent to a developer-controlled server.

For a commercial launch, the next steps are secure accounts and backup, a reviewed privacy policy and retention controls, server-side receipt OCR and fraud checks, merchant agreements, observability, support flows, and store compliance review.

## Store builds

The app config includes Android package and iOS bundle identifiers plus camera/photo permission text. Store publishing still requires the owner's Google Play Console and Apple Developer accounts, identity and payment verification, signing credentials, store listings, privacy disclosures, and review. After creating an Expo account, run `npx eas-cli@latest login`, `npx eas-cli@latest build:configure`, and `npx eas-cli@latest build --platform all --profile production`. App Store review requires an Apple Developer membership; Google Play review requires a Play Console account.

This project is independent and is not affiliated with Nudge.
