# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Set up API Keys and Supabase

   Create a `.env` file in the root directory and add your API keys:
   
   ```
   EXPO_PUBLIC_DEEPSEEK_API_KEY=your_deepseek_api_key_here
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   
   **DeepSeek API Key:**
   - Get your API key from: https://platform.deepseek.com/api_keys
   - Sign up for a free account at https://platform.deepseek.com/
   - Go to API Keys section to create a new key
   - DeepSeek offers competitive pricing and OpenAI-compatible API
   
   **Supabase Setup:**
   1. Create a free account at https://supabase.com/
   2. Create a new project
   3. Go to Project Settings > API
   4. Copy your Project URL and anon/public key
   5. Run the database schema:
      - Go to SQL Editor in your Supabase dashboard
      - Copy and paste the contents of `supabase/schema.sql`
      - Run the SQL to create all tables and policies
   6. **Disable email confirmation** (important for development):
      - Go to Authentication > Settings
      - Turn OFF "Enable email confirmations"
      - This allows immediate login after signup
   
   **Note:** The `.env` file is already in `.gitignore` to keep your keys secure.

3. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
