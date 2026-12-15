import { useState, type FormEvent } from 'react';
import './ContactForm.css';

interface Labels {
  name: string;
  email: string;
  message: string;
  send: string;
  thankYouHeading: string;
  thankYouMessage: string;
  thankYouMessageLine2: string;
  error: string;
}

interface Props {
  labels: Labels;
}

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * Name, email and message, all required, posted as JSON to the mail
 * function. The hidden `honeypot` field catches bots: the function rejects
 * any submission where it isn't empty.
 */
export default function ContactForm({ labels }: Props) {
  const [status, setStatus] = useState<Status>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;

    // A filled honeypot is a bot: pretend it worked and send nothing.
    if (data.honeypot) {
      setStatus('sent');

      return;
    }

    setStatus('sending');

    const response = await fetch('/.netlify/functions/mail', {
      method: 'POST',
      body: JSON.stringify(data),
    }).catch(() => null);

    if (response?.ok) {
      form.reset();
      setStatus('sent');
    } else {
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div
        className="contact-form__thanks"
        role="status"
      >
        <p className="contact-form__thanks-heading">{labels.thankYouHeading}</p>
        <p>
          {labels.thankYouMessage} {labels.thankYouMessageLine2}
        </p>
      </div>
    );
  }

  return (
    <form
      className="contact-form"
      onSubmit={submit}
      aria-describedby={status === 'error' ? 'contact-form-error' : undefined}
    >
      <label className="contact-form__field">
        <span className="contact-form__label">{labels.name}</span>
        <input
          className="contact-form__input"
          name="name"
          type="text"
          autoComplete="name"
          required
        />
      </label>

      <label className="contact-form__field">
        <span className="contact-form__label">{labels.email}</span>
        <input
          className="contact-form__input"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>

      <label className="contact-form__field">
        <span className="contact-form__label">{labels.message}</span>
        <textarea
          className="contact-form__input"
          name="message"
          rows={5}
          required
        />
      </label>

      <input
        className="contact-form__honeypot"
        name="honeypot"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        defaultValue=""
      />

      <button
        className="contact-form__submit"
        type="submit"
        disabled={status === 'sending'}
      >
        {labels.send}
      </button>

      {status === 'error' && (
        <p
          id="contact-form-error"
          className="contact-form__error"
          role="alert"
        >
          {labels.error}{' '}
          <a
            className="link"
            href="https://www.linkedin.com/in/alexkcollier/"
            target="_blank"
            rel="noopener nofollow"
          >
            LinkedIn
          </a>
          .
        </p>
      )}
    </form>
  );
}
