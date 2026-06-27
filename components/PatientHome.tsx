'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FlaskConical,
  Phone,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Menu,
  X,
  Clock,
  Shield,
  Home,
  Search,
  MapPin,
  Heart,
  MessageCircle,
  TestTube,
  Check,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Test } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

const features = [
  { icon: Phone, title: 'Book by Phone', description: 'Just enter your phone number — no account needed, no long forms' },
  { icon: Home, title: 'Free Home Collection', description: 'Our phlebotomist comes to your home at your preferred time' },
  { icon: Clock, title: 'Reports in 24 hrs', description: 'Receive your digital report on WhatsApp within 24 hours' },
  { icon: Shield, title: 'NABL Certified Lab', description: 'Internationally accredited lab with 100% accurate results' },
];

type Step = 'phone' | 'details' | 'done';

export default function PatientHome() {
  const [tests, setTests] = useState<Test[]>([]);
  const [allTests, setAllTests] = useState<Test[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    requested_tests: '',
    preferred_date: '',
    collection_type: 'home_collection',
  });
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { loadTests(); }, []);

  const loadTests = async () => {
    try {
      const { data } = await supabase.from('tests').select('*').eq('is_active', true).order('name');
      if (data) {
        setAllTests(data);
        setTests(data.slice(0, 12));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTestSelection = (testId: string) => {
    setSelectedTestIds(prev =>
      prev.includes(testId)
        ? prev.filter(id => id !== testId)
        : [...prev, testId]
    );
  };

  const getSelectedTestsText = () => {
    const selectedTests = allTests.filter(t => selectedTestIds.includes(t.id));
    return selectedTests.map(t => t.name).join(', ') || '';
  };

  const handlePhoneNext = async () => {
    const cleaned = phone.replace(/\s/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setPhoneError('Please enter a valid 10-digit Indian mobile number');
      return;
    }
    setPhoneError('');
    setIsCheckingPhone(true);
    const { data } = await supabase.from('patients').select('name').eq('phone', cleaned).maybeSingle();
    if (data?.name) setForm(f => ({ ...f, name: data.name! }));
    setIsCheckingPhone(false);
    setStep('details');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setIsSubmitting(true);
    try {
      const selectedTestsText = getSelectedTestsText();
      const bookingData = {
        name: form.name.trim(),
        phone: phone.replace(/\s/g, ''),
        address: form.address,
        requested_tests: selectedTestsText || form.requested_tests || null,
        preferred_date: form.preferred_date || null,
        collection_type: form.collection_type,
        status: 'new_request',
      };

      const { error } = await supabase.from('appointment_requests').insert(bookingData);
      if (error) throw error;

      // Send email notification
      const API = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-api`;
      await fetch(`${API}/notify-booking`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        },
        body: JSON.stringify(bookingData),
      }).catch(() => {}); // Silently fail if email fails

      setStep('done');
    } catch {
      // Error handling
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetBooking = () => {
    setStep('phone');
    setPhone('');
    setPhoneError('');
    setForm({ name: '', address: '', requested_tests: '', preferred_date: '', collection_type: 'home_collection' });
    setSelectedTestIds([]);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-teal-500 rounded-xl flex items-center justify-center shadow">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900">Jaithra Lab</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm">
            {[['Home', '#home'], ['Tests', '#tests'], ['How It Works', '#how'], ['Contact', '#contact']].map(([l, h]) => (
              <a key={l} href={h} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">{l}</a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <Link href="/track" className="text-sm font-medium text-gray-600 hover:text-blue-600 px-3 py-1.5 transition-colors">
              Track Booking
            </Link>
            <a href="#book">
              <Button size="sm" className="bg-gradient-to-r from-blue-600 to-teal-500 hover:opacity-90 text-white shadow">
                Book a Test
              </Button>
            </a>
          </div>

          <button className="md:hidden p-1" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3 text-sm">
            {[['Home', '#home'], ['Tests', '#tests'], ['How It Works', '#how'], ['Contact', '#contact']].map(([l, h]) => (
              <a key={l} href={h} className="block text-gray-700 font-medium py-1" onClick={() => setMobileMenuOpen(false)}>{l}</a>
            ))}
            <Link href="/track" className="block text-gray-700 font-medium py-1" onClick={() => setMobileMenuOpen(false)}>Track Booking</Link>
            <a href="#book" onClick={() => setMobileMenuOpen(false)}>
              <Button size="sm" className="w-full bg-gradient-to-r from-blue-600 to-teal-500 text-white mt-2">Book a Test</Button>
            </a>
          </div>
        )}
      </header>

      {/* HERO + BOOKING CARD */}
      <section id="home" className="bg-gradient-to-br from-blue-50 via-white to-teal-50 pt-16 pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold rounded-full px-3.5 py-1.5 mb-6">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                50,000+ Patients Trust Us
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 leading-[1.1] mb-5">
                Book a Lab Test<br />
                <span className="bg-gradient-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent">
                  With Just Your Phone
                </span>
              </h1>
              <p className="text-base text-gray-600 leading-relaxed mb-8 max-w-md">
                No registration, no login, no hassle. Enter your mobile number, pick your test, and we handle everything — including free home collection.
              </p>
              <div className="flex flex-wrap gap-5 mb-10">
                {[['100+', 'Tests'], ['Free', 'Home Collection'], ['24 hr', 'Reports'], ['NABL', 'Certified']].map(([val, lbl]) => (
                  <div key={lbl} className="text-center">
                    <p className="text-2xl font-extrabold text-blue-600">{val}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{lbl}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-500">
                {[['1', 'Enter Phone'], ['2', 'Choose Test'], ['3', 'We Come to You']].map(([n, t], i) => (
                  <div key={n} className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{n}</span>
                    <span className="font-medium text-gray-700">{t}</span>
                    {i < 2 && <ChevronRight className="w-4 h-4 text-gray-300" />}
                  </div>
                ))}
              </div>
            </div>

            <div id="book">
              <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-teal-500 px-7 py-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                      <TestTube className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-white font-bold text-lg">Book a Test Now</h2>
                      <p className="text-blue-100 text-xs">Free home collection available</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    {(['phone', 'details', 'done'] as Step[]).map((s, i) => (
                      <div key={s} className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold transition-all ${step === s || (step === 'done' && i <= 2) ? 'bg-white text-blue-600' : 'bg-white/30 text-white'}`}>
                          {step === 'done' && i < 2 ? <CheckCircle2 className="w-4 h-4 text-teal-500" /> : i + 1}
                        </div>
                        {i < 2 && <div className={`flex-1 h-0.5 w-8 rounded ${i < (['phone', 'details', 'done'] as Step[]).indexOf(step) ? 'bg-white' : 'bg-white/30'}`} />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-7 py-6">
                  {step === 'phone' && (
                    <div className="space-y-5">
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg mb-1">Enter Your Phone Number</h3>
                        <p className="text-sm text-gray-500">We&apos;ll call you within 15 minutes to confirm.</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="phone-input" className="text-sm font-semibold text-gray-700">Mobile Number</Label>
                        <div className="flex gap-2">
                          <div className="flex items-center px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 font-medium select-none">
                            +91
                          </div>
                          <Input
                            id="phone-input"
                            type="tel"
                            placeholder="98765 43210"
                            value={phone}
                            maxLength={10}
                            onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); setPhoneError(''); }}
                            onKeyDown={(e) => e.key === 'Enter' && handlePhoneNext()}
                            className="flex-1 text-base font-semibold tracking-widest"
                            autoFocus
                          />
                        </div>
                        {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
                      </div>
                      <Button
                        onClick={handlePhoneNext}
                        disabled={isCheckingPhone || phone.length < 10}
                        className="w-full bg-gradient-to-r from-blue-600 to-teal-500 hover:opacity-90 text-white h-11 text-base font-semibold"
                      >
                        {isCheckingPhone ? 'Checking...' : 'Continue'}
                        <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                      <p className="text-xs text-center text-gray-400">No registration needed. Your number is never shared.</p>
                    </div>
                  )}

                  {step === 'details' && (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg mb-0.5">A Few Quick Details</h3>
                        <p className="text-sm text-gray-500">Booking for <span className="font-semibold text-blue-600">+91 {phone}</span></p>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-semibold text-gray-700">Your Name *</Label>
                        <Input
                          placeholder="Full name"
                          value={form.name}
                          onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                          required
                          className="h-10"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold text-gray-700">Select Tests</Label>
                        <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-1.5 bg-gray-50">
                          {allTests.length === 0 ? (
                            <p className="text-xs text-gray-400 text-center py-2">Loading tests...</p>
                          ) : (
                            allTests.map((test) => {
                              const isSelected = selectedTestIds.includes(test.id);
                              return (
                                <button
                                  key={test.id}
                                  type="button"
                                  onClick={() => toggleTestSelection(test.id)}
                                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-all ${
                                    isSelected
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-white hover:bg-blue-50 text-gray-700 border border-gray-100'
                                  }`}
                                >
                                  <div className="flex-1 min-w-0">
                                    <p className={`text-sm font-medium truncate ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                                      {test.name}
                                    </p>
                                    <p className={`text-xs ${isSelected ? 'text-blue-100' : 'text-gray-400'}`}>
                                      {formatCurrency(test.price)}
                                    </p>
                                  </div>
                                  {isSelected && <Check className="w-4 h-4 ml-2 flex-shrink-0" />}
                                </button>
                              );
                            })
                          )}
                        </div>
                        {selectedTestIds.length > 0 && (
                          <p className="text-xs text-blue-600 font-medium">
                            {selectedTestIds.length} test{selectedTestIds.length > 1 ? 's' : ''} selected (Total: {formatCurrency(allTests.filter(t => selectedTestIds.includes(t.id)).reduce((sum, t) => sum + t.price, 0))})
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-semibold text-gray-700">Other Tests (if not in list)</Label>
                        <Textarea
                          placeholder="Type any other tests you need..."
                          value={form.requested_tests}
                          onChange={(e) => setForm(f => ({ ...f, requested_tests: e.target.value }))}
                          className="resize-none h-12 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-semibold text-gray-700">Collection Type</Label>
                        <Select value={form.collection_type} onValueChange={(v) => setForm(f => ({ ...f, collection_type: v }))}>
                          <SelectTrigger className="h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="home_collection">Home Collection (Free)</SelectItem>
                            <SelectItem value="lab_visit">I&apos;ll Visit the Lab</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {form.collection_type === 'home_collection' && (
                        <div className="space-y-1.5">
                          <Label className="text-sm font-semibold text-gray-700">Your Address</Label>
                          <Textarea
                            placeholder="House/flat no., street, area, city"
                            value={form.address}
                            onChange={(e) => setForm(f => ({ ...f, address: e.target.value }))}
                            className="resize-none h-16 text-sm"
                          />
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <Label className="text-sm font-semibold text-gray-700">Preferred Date</Label>
                        <Input
                          type="date"
                          min={new Date().toISOString().split('T')[0]}
                          value={form.preferred_date}
                          onChange={(e) => setForm(f => ({ ...f, preferred_date: e.target.value }))}
                          className="h-10"
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button type="button" variant="outline" onClick={resetBooking} className="flex-1 h-10">
                          Back
                        </Button>
                        <Button
                          type="submit"
                          disabled={isSubmitting || !form.name.trim()}
                          className="flex-1 h-10 bg-gradient-to-r from-blue-600 to-teal-500 hover:opacity-90 text-white font-semibold"
                        >
                          {isSubmitting ? 'Booking...' : 'Confirm Booking'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {step === 'done' && (
                    <div className="py-4 text-center space-y-4">
                      <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-9 h-9 text-teal-500" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-xl mb-1">Booking Confirmed!</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">
                          We received your request for <span className="font-semibold text-gray-700">+91 {phone}</span>.<br />
                          Our team will call you within <span className="font-semibold text-blue-600">15 minutes</span> to confirm.
                        </p>
                      </div>
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-left space-y-2 text-sm">
                        <p className="flex items-center gap-2 text-blue-700 font-medium">
                          <MessageCircle className="w-4 h-4" /> You&apos;ll also get a WhatsApp confirmation
                        </p>
                        <p className="flex items-center gap-2 text-gray-600">
                          <Clock className="w-4 h-4 text-gray-400" /> Report delivered within 24 hours
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={resetBooking} className="flex-1 bg-gradient-to-r from-blue-600 to-teal-500 text-white">
                          Book Another Test
                        </Button>
                        <Link href="/track" className="flex-1">
                          <Button variant="outline" className="w-full">Track Booking</Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Simple Process</p>
            <h2 className="text-3xl font-extrabold text-gray-900">How It Works</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Phone, step: '01', title: 'Enter Your Phone', desc: 'Just your mobile number — no account or password needed' },
              { icon: TestTube, step: '02', title: 'Choose Your Tests', desc: 'Pick from 100+ tests or let our team guide you' },
              { icon: Home, step: '03', title: 'We Come to You', desc: 'Phlebotomist arrives at your home at scheduled time' },
              { icon: MessageCircle, step: '04', title: 'Get Report on WhatsApp', desc: 'Digital report delivered in 24 hrs directly to your phone' },
            ].map(({ icon: Icon, step, title, desc }) => (
              <div key={step} className="relative text-center p-6 rounded-2xl border border-gray-100 hover:border-blue-200 hover:shadow-lg transition-all bg-white">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-blue-600 to-teal-500 text-white text-xs font-bold px-3 py-1 rounded-full">{step}</span>
                </div>
                <div className="mt-4 w-12 h-12 bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR TESTS */}
      <section id="tests" className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Test Catalogue</p>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Popular Health Tests</h2>
            <p className="text-gray-500 max-w-xl mx-auto text-sm">All tests include free home collection and digital report on WhatsApp</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-40">
                    <div className="w-10 h-10 bg-gray-200 rounded-xl mb-3" />
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-full mb-4" />
                    <div className="h-5 bg-gray-200 rounded w-1/3" />
                  </div>
                ))
              : tests.map((test) => (
                  <div key={test.id} className="group bg-white rounded-2xl p-5 border border-gray-100 hover:border-blue-200 hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl flex items-center justify-center">
                        <Heart className="w-5 h-5 text-blue-600" />
                      </div>
                      {test.category && (
                        <span className="text-[11px] font-medium px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{test.category}</span>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1 group-hover:text-blue-600 transition-colors">{test.name}</h3>
                    <p className="text-xs text-gray-400 mb-4 line-clamp-2">{test.description}</p>
                    <div className="flex items-end justify-between">
                      <p className="text-lg font-extrabold text-gray-900">{formatCurrency(test.price)}</p>
                      <span className="text-xs text-teal-600 font-semibold">{test.report_delivery_time || '24 hrs'}</span>
                    </div>
                  </div>
                ))
            }
          </div>
          <div className="text-center mt-10">
            <a href="#book">
              <Button className="bg-gradient-to-r from-blue-600 to-teal-500 text-white hover:opacity-90 px-10 h-11 text-base font-semibold">
                Book Any Test Now
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* TRACK BOOKING */}
      <section id="track" className="py-20 bg-white">
        <div className="max-w-xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Track Status</p>
          <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Track Your Booking</h2>
          <p className="text-gray-500 text-sm mb-8">Check your appointment status, report, and payments</p>

          <Link href="/track">
            <Button size="lg" className="bg-gradient-to-r from-blue-600 to-teal-500 hover:opacity-90 text-white font-semibold px-8 gap-2">
              <Search className="w-5 h-5" />
              Track Your Booking
            </Button>
          </Link>
        </div>
      </section>

      {/* WHATSAPP CTA BANNER */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-teal-500">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <MessageCircle className="w-12 h-12 text-white/80 mx-auto mb-4" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">Prefer to Book on WhatsApp?</h2>
          <p className="text-white/80 text-sm mb-8 max-w-lg mx-auto">
            Send us a WhatsApp message and our team will help you book in under 2 minutes.
          </p>
          <a
            href={`https://wa.me/919876543210?text=${encodeURIComponent('Hello,\n\nI would like to book a blood test.\n\nName:\nPhone:\nAddress:\nRequired Test:\nPreferred Date:\nCollection Type: Home Collection')}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-50 font-bold px-10 shadow-xl">
              <MessageCircle className="mr-2 w-5 h-5" />
              Chat on WhatsApp
            </Button>
          </a>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Get in Touch</p>
            <h2 className="text-3xl font-extrabold text-gray-900">Contact Us</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-5 max-w-3xl mx-auto">
            {[
              { icon: Phone, label: 'Call Us', value: '+91 9988696997', sub: 'Mon–Sun 7AM–8PM' },
              { icon: MessageCircle, label: 'WhatsApp', value: '+91 9988696997', sub: 'Quick booking & support' },
              { icon: MapPin, label: 'Lab Address', value: 'ByPass Road', sub: 'Sangareddy, State Telanghana' },
            ].map(({ icon: Icon, label, value, sub }) => (
              <div key={label} className="text-center p-6 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-5 h-5 text-blue-600" />
                </div>
                <p className="text-xs text-gray-400 mb-1">{label}</p>
                <p className="font-bold text-gray-900 text-sm">{value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold">Jaithra Lab</span>
          </div>
          <p className="text-gray-400 text-sm text-center">© {new Date().getFullYear()} Jaithra Lab. All rights reserved.</p>
          <a href="/admin/login" className="text-gray-600 hover:text-gray-400 text-xs transition-colors">Admin Login</a>
        </div>
      </footer>

      {/* STICKY MOBILE BAR */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 px-4 py-3 shadow-2xl">
        <div className="flex gap-2">
          <Link href="/track" className="flex-1">
            <Button variant="outline" className="w-full h-11 font-semibold">
              <Search className="w-4 h-4 mr-1" /> Track
            </Button>
          </Link>
          <a href="#book" className="flex-2 flex-grow-[2]">
            <Button className="w-full h-11 bg-gradient-to-r from-blue-600 to-teal-500 text-white font-bold text-base">
              <Phone className="w-4 h-4 mr-2" /> Book a Test Now
            </Button>
          </a>
        </div>
      </div>
      <div className="md:hidden h-20" />
    </div>
  );
}
