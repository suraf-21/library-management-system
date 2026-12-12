import { useState } from 'react';
import type { FormEvent } from 'react';
import { Clock, Mail, MapPin, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          Contact &amp; Support
        </span>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F2342]">
          Get in Touch with the Library Desk
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Questions about membership registration, book donations, or circulation policies? Send a
          note below.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Send a Message</CardTitle>
            <CardDescription>Our circulation team responds during library hours.</CardDescription>
          </CardHeader>
          <CardContent>
            {submitted && (
              <div
                role="status"
                className="mb-4 rounded-md border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]"
              >
                Your message has been noted for the library desk. For urgent account requests, please
                visit or sign in to your Member Portal.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="contact-name">Your Name</Label>
                <Input
                  id="contact-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-email">Email Address</Label>
                <Input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message</Label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you?"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F2342] placeholder:text-[#64748B] focus-visible:border-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/20"
                />
              </div>

              <Button type="submit">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Library Desk Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#475569]">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <div>
                <p className="font-medium text-[#0F2342]">Main Reading &amp; Lending Hall</p>
                <p>Central Library Avenue, Reading Wing</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <div>
                <p className="font-medium text-[#0F2342]">Hours</p>
                <p>Mon – Sat: 8:30 AM – 6:30 PM</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <div>
                <p className="font-medium text-[#0F2342]">Email</p>
                <p>desk@libracore.local</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}