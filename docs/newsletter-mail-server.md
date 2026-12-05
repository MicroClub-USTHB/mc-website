# Newsletter mail server (VPS)

Three services: the website, the newsletter worker, and a send-only Postfix server.

## Before anything

1. Ask the VPS provider whether outgoing **port 25** is open. From the server:
   `nc -vz gmail-smtp-in.l.google.com 25`. Without it, nothing can be delivered.
2. Set the server's **reverse DNS** (PTR) to `mail.microclub.info`, in the provider's panel.

## DNS records

| Name                                  | Type | Value                                                      |
| ------------------------------------- | ---- | ---------------------------------------------------------- |
| `mail.microclub.info`                 | A    | the VPS address                                            |
| `news.microclub.info`                 | TXT  | `v=spf1 ip4:<VPS address> -all`                            |
| `mail._domainkey.news.microclub.info` | TXT  | the DKIM key the mail server generates (see below)         |
| `_dmarc.news.microclub.info`          | TXT  | `v=DMARC1; p=none; rua=mailto:dmarcreports@microclub.info` |

Newsletters use the subdomain so their reputation stays apart from the club's other email.

## Start the mail server

```bash
docker compose -f deploy/mail/docker-compose.yml up -d
docker compose -f deploy/mail/docker-compose.yml exec mail sh -c 'cat /etc/opendkim/keys/*.txt'
```

Keep the `dkim-keys` volume: new keys need a new DNS record.

## The worker

A second service built from the same repository with the Docker build target `worker`, on the
`newsletter` network, with:

```
MONGODB_URI=            the website's
BETTER_AUTH_URL=https://www.microclub.info
NEWSLETTER_FROM_EMAIL="Micro Club <hello@news.microclub.info>"
NEWSLETTER_SMTP_HOST=mail
NEWSLETTER_SMTP_PORT=587
NEWSLETTER_SMTP_ALLOW_SELF_SIGNED=true
NEWSLETTER_PER_MINUTE=10
NEWSLETTER_DAILY_LIMIT=100
```

## Warm up

A new server has no reputation. Raise `NEWSLETTER_DAILY_LIMIT` slowly, for example 100, 200, 400,
800, 1500, 3000, a few days each, and stop raising it if mail lands in spam. At 3000 a day, 10 000
subscribers take about four days.

Check a message at <https://www.mail-tester.com> before the first campaign, and register the domain
with Google Postmaster Tools.

## Bounces

Addresses refused while sending are handled at once. Reports that arrive later by email need a
mailbox the worker can read over IMAP:

1. Create a mailbox, for example `bounces@news.microclub.info`, with any mail host, and point the
   subdomain's MX record to that host.
2. Set `NEWSLETTER_BOUNCE_ADDRESS` to it and fill `NEWSLETTER_BOUNCE_IMAP_*` on the worker. The
   address's domain must be in the mail server's `ALLOWED_SENDER_DOMAINS`.

Every five minutes the worker reads the unread reports and unsubscribes mailboxes that do not
exist, only for addresses it wrote to in the last seven days.
