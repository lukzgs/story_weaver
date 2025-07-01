# Firestore TTL Setup Script

This script automates the creation of the Time-to-Live (TTL) policy for the `games` collection in Firestore.

## Purpose

The script configures Firestore to automatically delete documents from the `games` collection when their `expireAt` timestamp is in the past. This is used to clean up finished games automatically.

## Prerequisites

1.  **Google Cloud SDK (`gcloud`)**: You must have the `gcloud` CLI installed and authenticated. This is pre-configured in Firebase Studio.
    *   To use this locally, you would need to:
        *   [Install the Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
        *   Authenticate: `gcloud auth login`
        *   Set your project: `gcloud config set project <YOUR_FIREBASE_PROJECT_ID>` (Replace `<YOUR_FIREBASE_PROJECT_ID>` with your actual project ID).

## Usage

1.  Run the following command from your terminal:
    ```sh
    npm run setup:ttl
    ```

The script will apply the TTL policy to your Firestore database. The operation is idempotent, meaning you can run it multiple times without causing issues.
