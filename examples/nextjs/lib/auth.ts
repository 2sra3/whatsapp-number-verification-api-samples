// Replace this with your own sign-in. The number that arrives here has been confirmed by WhatsApp.
// Typical body: look the user up by phone, create one if the visitor is signing up, then set a session cookie
// with your session library (Auth.js, Lucia, iron-session, or your own).
export async function signInOrCreate(phone: string): Promise<void> {
  // const user = (await db.user.findUnique({ where: { phone } })) ?? (await db.user.create({ data: { phone } }));
  // await createSession(user.id);
  console.log('verified phone number:', phone);
}
