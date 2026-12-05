KAHANI BRIDAL CLOUD STARTER
===========================

ഈ ZIP ഒരു തുടക്ക project ആണ്; പൂർത്തിയായ production app അല്ല.

ഇതിൽ:
- Netlify Functions API
- Netlify Database-നുള്ള SQL migration
- Sales / Booking insert API
- Sales history update/delete ഇല്ല (staff പഴയ sales മാറ്റാതിരിക്കാൻ)
- Netlify Identity login integration-ന്റെ തുടക്ക UI
- Dress / Outside Designer tables-ന്റെ schema

ഇനിയും ചെയ്യേണ്ടത്:
1. Netlify Identity നിങ്ങളുടെ kahanirental site-ൽ enable ചെയ്യുക.
2. Owner account-ന് owner role നൽകുന്ന സുരക്ഷിത admin setup ചെയ്യുക.
3. Staff account സൃഷ്ടിക്കുകയും staff role ഉറപ്പാക്കുകയും ചെയ്യുക.
4. Designer/dress create forms, photo storage, notifications, reports എന്നിവ പൂർത്തിയാക്കുക.
5. Test data ഉപയോഗിച്ച് login/permissions പരിശോധിച്ചശേഷം മാത്രം യഥാർത്ഥ customer data ചേർക്കുക.

Deploy:
- ZIP extract ചെയ്ത് ഉള്ളിലെ ഫയലുകൾ site root-ൽ വരണം (index.html, package.json, netlify.toml).
- Netlify CLI/linked Git deploy ഉപയോഗിച്ച് build ചെയ്യണം; ZIP-നെ നേരിട്ട് static manual deploy ചെയ്യുന്നത് Functions/Database migrations പ്രവർത്തിപ്പിക്കില്ല.
- Deploy ചെയ്താൽ migration apply ചെയ്യപ്പെടാൻ @netlify/database dependency ഉണ്ടായിരിക്കണം.
- Hosted DB-യിൽ നേരിട്ട് SQL DDL മാറ്റരുത്; പുതിയ migration ഫയൽ വഴിയാണ് schema മാറ്റം.

സുരക്ഷ:
- Password, database connection string, API token എന്നിവ ആരോടും പങ്കിടരുത്.
- ഈ starter-ൽ photo uploads/push notifications ഉൾപ്പെടുത്തിയിട്ടില്ല.
- Netlify Identity user context function-ൽ ലഭ്യമാകുന്ന വിധം site configuration പൂർത്തിയാക്കിയില്ലെങ്കിൽ API 401 നൽകും.
