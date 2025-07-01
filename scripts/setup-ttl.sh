#!/bin/bash
# This script configures the Time-to-Live (TTL) policy for the 'games' collection.
# It enables automatic deletion of documents based on the 'expireAt' field.

echo "Configuring TTL policy for 'games' collection on field 'expireAt'..."

# The 'gcloud firestore fields ttls update' command with '--enable-ttl' is idempotent.
# It will enable the TTL policy on the specified field. If it's already enabled,
# it will confirm the existing configuration without making changes.
gcloud firestore fields ttls update expireAt \
  --collection-group=games \
  --database='(default)' \
  --enable-ttl

echo "TTL policy configuration complete."
echo "Firestore will now automatically delete documents in the 'games' collection when their 'expireAt' timestamp has passed."
echo "Note: Deletion may not be instantaneous and can take up to 72 hours after the expiration time."
