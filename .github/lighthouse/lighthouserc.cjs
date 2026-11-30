module.exports = {
  ci: {
    // preview.drinkboostup.cz is a public custom domain. Sending the Vercel
    // bypass header here would also attach it to fonts, Supabase and analytics
    // requests, forcing unnecessary CORS preflights and distorting the audit.
    collect: {}
  }
};
