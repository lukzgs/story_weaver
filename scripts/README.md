# Firestore TTL Setup Script

This script automates the creation of the Time-to-Live (TTL) policy for the `games` collection in Firestore. This is used to automatically delete finished games after a certain period.

## Usage in Firebase Studio

Simply run the following command from the terminal in Firebase Studio:

```sh
npm run setup:ttl
```

The environment in Firebase Studio is already configured with your project's credentials, so no additional setup is required. The script will apply the TTL policy directly to your Firestore database.

---

## Usage for Local Development (Outside Firebase Studio)

If you are running this project on your local machine, you will need to set up the Google Cloud SDK first.

### Prerequisites

1.  **Install Google Cloud SDK (`gcloud`)**: Follow the official instructions to [install the Google Cloud SDK](https://cloud.google.com/sdk/docs/install).

2.  **Authenticate**: Log in to your Google account.
    ```sh
    gcloud auth login
    ```

3.  **Set Your Project**: Tell `gcloud` which Firebase project to use.
    ```sh
    gcloud config set project <YOUR_FIREBASE_PROJECT_ID>
    ```
    You can find your **Project ID** in your [Firebase Project Settings](https://console.firebase.google.com/project/_/settings/general) under the "General" tab. It's also available in this project's environment variables.

### Running the Script Locally

Once the prerequisites are met, you can run the same command:

```sh
npm run setup:ttl
```

The script will apply the TTL policy to your Firestore database. The operation is idempotent, meaning you can run it multiple times without causing issues.
