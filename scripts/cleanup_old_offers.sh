#!/bin/bash

BATCH_SIZE=2000
TOTAL_DELETED=0

echo "Starting cleanup of offers before 2026-01-01..."
echo "Batch size: $BATCH_SIZE"
echo ""

while true; do
  RESULT=$(psql "$DATABASE_URL" -t -c "DELETE FROM offers WHERE id IN (SELECT id FROM offers WHERE created_at < '2026-01-01 00:00:00' LIMIT $BATCH_SIZE) RETURNING id;" 2>&1)
  
  DELETED=$(echo "$RESULT" | grep -c '^')
  
  if [ "$DELETED" -eq 0 ] || [ -z "$RESULT" ]; then
    echo ""
    echo "Cleanup complete! Total deleted: $TOTAL_DELETED"
    break
  fi
  
  TOTAL_DELETED=$((TOTAL_DELETED + DELETED))
  echo "Deleted batch: $DELETED | Total: $TOTAL_DELETED"
  
  sleep 0.5
done

REMAINING=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM offers WHERE created_at < '2026-01-01 00:00:00';")
echo "Remaining offers before 2026-01-01: $REMAINING"
