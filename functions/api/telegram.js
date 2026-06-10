export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const body = await request.json();
    const { name, email, message } = body;

    const text = `📩 New Message from VocabUp\n\nName: ${name}\nEmail: ${email}\nMessage: ${message}`;
    const tgUrl = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`;

    const res = await fetch(tgUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TG_CHAT_ID,
        text: text
      })
    });

    if (!res.ok) return new Response('Telegram API Error', { status: 500 });
    return new Response('Success', { status: 200 });

  } catch (err) {
    return new Response('Bad Request', { status: 400 });
  }
}