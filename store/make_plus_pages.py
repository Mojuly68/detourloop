"""Writes the website pages as they must read once DetourLoop Plus is on sale.

Run at launch: python store/make_plus_pages.py [YYYY-MM-DD]
Reads store/website/ (the live source, which still says "free") and writes store/website-plus/.
Nothing is uploaded. Every replacement must match exactly once, so a changed page fails loudly here
instead of going live half-updated.
"""
import datetime, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'website'), os.path.join(HERE, 'website-plus')

day = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date.today()
DATE = f'{day.day} {day:%B %Y}'

FREE_ANSWER = 'Yes. Every feature is free, with no ads, in-app purchases or subscriptions.'
ANSWER = ('DetourLoop is free to use, with no ads: trip planning, discovery, maps, your photo timeline and Replay with all its templates, '
          'plus 3 AI trip plans a month. DetourLoop Plus is an optional monthly or yearly subscription that adds golden hour and arrival '
          'weather for each stop, the spare-time stop picker and more AI. The price is shown in the app before you buy.')

PAGES = {
    'index.html': [
        ('then replays the trip as a story. Free, no ads.">', 'then replays the trip as a story. Free to use, no ads.">'),
        ('turns the trip into a story. Free, no ads.">', 'turns the trip into a story. Free to use, no ads.">'),
        ('from the real app. Free, no ads, no account needed to start.', 'from the real app. Free to use, no ads, no account needed to start.'),
        ('<b>Free, no ads, no tracking.</b>', '<b>Free to use, no ads, no tracking.</b>'),
        ('Free, with no ads.</p>', 'Free to use, with no ads.</p>'),
        # The same answer is in the visible FAQ and in the structured data.
        (FREE_ANSWER, ANSWER, 2),
    ],
    'support.html': [
        (f'<p>{FREE_ANSWER}</p>', f'''<p>{ANSWER}</p>
<h3>How do I cancel DetourLoop Plus?</h3>
<p>Subscriptions are handled by Apple or Google. On iPhone open <strong>Settings → your name → Subscriptions</strong>; on Android open <strong>Google Play → your profile → Payments and subscriptions</strong>. Cancel at least 24 hours before the period (or free trial) ends. You keep Plus until that date.</p>
<h3>I paid, but Plus isn't showing</h3>
<p>Check you are signed in to the Apple or Google account you bought it with, then open <strong>Profile → Plan</strong> and tap <strong>Restore purchases</strong>. If it still doesn't appear, email us.</p>
<h3>Can I get a refund?</h3>
<p>Refunds are decided by the store you bought from: Apple at <a href="https://reportaproblem.apple.com/">reportaproblem.apple.com</a>, or Google Play in your order history.</p>
<h3>Does deleting my account cancel Plus?</h3>
<p>No. Cancel the subscription in the App Store or Google Play first, or it keeps renewing.</p>'''),
    ],
    'terms.html': [
        ('Effective 20 December 2026 (first version', f'Effective {DATE} (first version'),
        ('<meta name="description" content="Terms of use for the free DetourLoop travel app.">',
         '<meta name="description" content="Terms of use for the DetourLoop travel app and DetourLoop Plus.">'),
        ('<p>DetourLoop is free, with no in-app purchases or subscriptions. If we ever add an optional paid plan, its price and terms will be shown in the app before you buy, and these terms will be updated first.</p>',
         '''<p>DetourLoop is free to use. <strong>DetourLoop Plus</strong> is an optional subscription that adds golden hour and arrival weather for each stop, the spare-time stop picker, 40 AI trip plans a month and up to 25 other AI requests a day. Your trips, photos and replays stay yours to view and export on any plan.</p>

<h2>DetourLoop Plus subscription</h2>
<ul>
<li>Plus is sold as a monthly or a yearly subscription (US prices: $2.99 a month or $19.99 a year). Prices vary by country; the price shown in the app before you buy is the one that applies.</li>
<li>The yearly plan may start with a 7-day free trial for people who have not had one. If you don't cancel at least 24 hours before the trial ends, the yearly price is charged.</li>
<li>Payment is taken by Apple or Google from your store account. The subscription renews automatically for the same period until you cancel, at least 24 hours before the current period ends, in your App Store or Google Play account settings.</li>
<li>Cancelling stops the next renewal; Plus stays on until the period you paid for ends. Refunds follow Apple's or Google's rules.</li>
<li>Deleting the app or your DetourLoop account does not cancel the subscription.</li>
<li>Forecasts, sun times, drive times and AI text are estimates and can be wrong. AI requests are subject to the limits above.</li>
</ul>'''),
    ],
    'privacy.html': [
        ('Effective 20 December 2026 (first version', f'Effective {DATE} (first version'),
        ('<li><strong>A daily counter</strong> of AI requests, used only to apply the daily limit.</li>',
         '<li><strong>A daily counter</strong> of AI requests, used only to apply the daily and monthly limits.</li>\n<li><strong>Your plan</strong>, if you subscribe to DetourLoop Plus: monthly or yearly, its status, renewal date and the store\'s transaction number.</li>'),
        ('<p>DetourLoop is free and sells nothing in the app, so no purchase or payment data is collected. If paid features are ever offered, they will be bought through the App Store or Google Play, which handle the payment, and this policy will be updated first.</p>',
         '''<p>DetourLoop Plus is bought through the App Store or Google Play, which handle the payment. We never see your card or bank details.</p>
<p>To switch Plus on, check it and restore it, we use <a href="https://www.revenuecat.com/privacy">RevenueCat</a>. When Plus is offered, the app sends RevenueCat your account's random ID, and RevenueCat receives the store's record of your purchases (what you bought, when, price, currency, renewal and cancellation) with basic device and app information such as your IP address, operating system and app version. It tells our server your plan, so the AI limits and Plus features match it. RevenueCat keeps purchase records after you delete your DetourLoop account; email us if you want them deleted.</p>'''),
    ],
}


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, edits in PAGES.items():
        with open(os.path.join(SRC, name), encoding='utf-8', newline='') as f:
            text = f.read()
        nl = '\r\n' if '\r\n' in text else '\n'
        for old, new, *count in edits:
            want = count[0] if count else 1
            found = text.count(old)
            if found != want:
                raise SystemExit(f'{name}: expected {want} of {old[:60]!r}, found {found}. Update make_plus_pages.py.')
            text = text.replace(old, new.replace('\n', nl))
        with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='') as f:
            f.write(text)
        print(f'wrote website-plus/{name}')


main()
