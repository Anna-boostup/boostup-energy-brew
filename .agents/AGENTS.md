# Pravidla pro tento projekt

- **Databáze**: Tento projekt používá dvě databáze v Supabase. 
  1. Produkce (BoostUp page): `cqbzzdhxixmvfnqvrxwu`
  2. Vývoj (BoostUp page development): `gmbxcqqmnlsjvqghaxmu`

Při vytváření a aplikování nových databázových migrací a nasazování Edge Functions je nezbytné aplikovat změny do obou těchto prostředí, aby byla synchronizovaná. Změny se nejprve nasazují do vývojové databáze, a po ověření do produkční.
