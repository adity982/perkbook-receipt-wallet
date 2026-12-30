# Perkbook

[![Verify and deploy web demo](https://github.com/adity982/perkbook-receipt-wallet/actions/workflows/pages.yml/badge.svg)](https://github.com/adity982/perkbook-receipt-wallet/actions/workflows/pages.yml)
[![Latest Android demo](https://img.shields.io/github/v/release/adity982/perkbook-receipt-wallet?label=Android%20demo)](https://github.com/adity982/perkbook-receipt-wallet/releases/latest)
[![MIT license](https://img.shields.io/github/license/adity982/perkbook-receipt-wallet)](LICENSE)

An offline-first receipt wallet for Android, iOS, and web. Capture or choose a receipt image, enter the purchase details, see monthly spending by category, catch likely duplicate entries, and export a CSV ledger. Records stay on the user's device. A clearly marked sample record makes the demo easy to explore.

![Perkbook sample dashboard showing local monthly spending, category breakdown, and a clearly marked demo receipt](docs/perkbook-demo.png)

## Try it

- **[Open the live web demo](https://adity982.github.io/perkbook-receipt-wallet/)** — no account or install required. Start with the clearly marked sample record and avoid real sensitive receipts on a shared device.
- **[Download the latest Android demo APK](https://github.com/adity982/perkbook-receipt-wallet/releases/latest)** — an installable debug build for technical evaluation. It may require sideloading and is not a signed Play Store release.
- **Run from source** with Expo using the steps below.

See the [privacy notice](PRIVACY.md) and [store release preparation](STORE_RELEASE.md).

### Walk through the sample

1. Open the web demo in a fresh browser session and choose **Or try a clearly marked sample** on **Home**. The dashboard shows a ₹799 Groceries purchase from Demo Market.
2. Open **Receipts** and search for `Demo Market`. You can also search by category or purchase date.
3. Choose **Export all CSV** to download the complete ledger, including receipts outside the current search.
4. To clear the sample, choose **Delete** on the Demo Market row and confirm.
5. Add receipts from different months to use **Older** and **Newer** on Home to review each month's spending and category breakdown.

If anything gets in your way, [share feedback on GitHub](https://github.com/adity982/perkbook-receipt-wallet/issues/new?template=demo-feedback.md). Use the sample or fictional data in public reports.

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
- Monthly spending summary and category breakdown, with navigation between months containing receipts
- Duplicate detection for exact merchant/date/amount matches
- Receipt search by merchant, category, or purchase date, plus deletion and full-ledger CSV export
- Loading, empty, permission, validation, and storage error states
- Accessible button labels and responsive web preview

## Scope and data

This is a functional **pilot**, not a live merchant rewards service. It does not perform OCR, verify merchant receipts, issue rewards, synchronize accounts, or back up data to a server. Browser storage has limited capacity and can be cleared by the user. Receipts and images may contain personal information; do not use real sensitive receipts in a shared demo. No data is sent to a developer-controlled server.

For a commercial launch, the next steps are secure accounts and backup, a reviewed privacy policy and retention controls, server-side receipt OCR and fraud checks, merchant agreements, observability, support flows, and store compliance review.

## Store builds

The app config includes Android package and iOS bundle identifiers plus camera/photo permission text. Store publishing still requires the owner's Google Play Console and Apple Developer accounts, identity and payment verification, signing credentials, store listings, privacy disclosures, and review. After creating an Expo account, run `npx eas-cli@latest login`, `npx eas-cli@latest build:configure`, and `npx eas-cli@latest build --platform all --profile production`. App Store review requires an Apple Developer membership; Google Play review requires a Play Console account.

This project is independent and is not affiliated with Nudge.
