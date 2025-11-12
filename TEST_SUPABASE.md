# Testing Supabase Connection

## Quick Test

1. **Make sure your `.env.local` file has the Supabase credentials:**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_DATABASE_URL=your-connection-string
   ```

2. **Restart your development server** (important!):
   ```bash
   # Stop the server (Ctrl+C) and restart
   npm run dev
   ```

3. **Test the connection:**
   - Open your browser
   - Go to: `http://localhost:3000/api/test-supabase`
   - You should see a JSON response with connection status

## Expected Success Response

```json
{
  "success": true,
  "message": "✅ Supabase connection successful!",
  "tables": {
    "users": "Connected",
    "categories": "Connected",
    "products": "Connected",
    "orders": "Connected",
    ...
  },
  "recordCounts": {
    "users": { "count": 0 },
    "categories": { "count": 0 },
    ...
  }
}
```

## Troubleshooting

### Error: "Missing Supabase environment variables"
- Check that `.env.local` exists in your project root
- Verify all four Supabase variables are set
- Restart your dev server after adding/updating `.env.local`

### Error: "Failed to connect to Supabase"
- Verify your Supabase project URL is correct
- Check that your anon key is correct
- Make sure your Supabase project is active (not paused)
- Check Supabase dashboard → Settings → API for correct values

### Error: "relation does not exist"
- The tables haven't been created in Supabase yet
- Go to Supabase SQL Editor and run the schema from `supabase-schema.sql`
- Verify tables exist in Supabase dashboard → Table Editor

### Error: "permission denied"
- Check Row Level Security (RLS) policies in Supabase
- For testing, you can temporarily disable RLS (not recommended for production)
- Or use the service role key for admin operations

## Next Steps After Successful Connection

1. ✅ Connection works - you can now migrate data
2. Create a migration script to move JSON data to Supabase
3. Update `data-service.ts` to use Supabase instead of files
4. Test CRUD operations on each table

