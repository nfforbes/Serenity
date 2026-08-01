'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import Script from 'next/script';
import SEO from '../../components/SEO';
import PublicTopMenu from '../../components/PublicTopMenu';
import {
  Container,
  Typography,
  Box,
  Card,
} from '@mui/material';
import {
  Login,
  Email,
  Phone,
  WhatsApp,
  Place,
  Schedule,
  Star,
} from '@mui/icons-material';
import { useSiteBranding } from '../../hooks/useSiteBranding';

export default function ContactPageClient() {
  const { user } = useUser();
  const {
    phone,
    phoneTel,
    email,
    emailHref,
    whatsappHref,
    address,
  } = useSiteBranding();
  const [locations, setLocations] = useState([]);
  const [review, setReview] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/contact-page', { cache: 'no-store' });
        const data = await res.json();
        if (cancelled) return;
        setLocations(Array.isArray(data.locations) ? data.locations : []);
        setReview(data.review || null);
      } catch {
        if (!cancelled) {
          setLocations([]);
          setReview(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {/* Google Analytics */}
      {process.env.NEXT_PUBLIC_GA_ID && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', {
                  page_path: window.location.pathname,
                });
              `,
            }}
          />
        </>
      )}
      <SEO
        title="Contact Us | Mental Health Care Jamaica | Serenity by LuKaria"
        description="Contact Serenity by LuKaria for mental health care in Jamaica. Registered office Kingston. Ask about virtual consultations and program enrollment."
        keywords="contact mental health clinic Jamaica, mental health consultation Jamaica, telehealth Jamaica contact, Dr. Kadria Fairclough"
        canonical="https://www.lukariagroup.com/contact"
      />
      {/* NAP for local SEO: full address only on this page (not homepage) */}
      <PublicTopMenu currentPath="/contact" />

      {/* Top Navigation Bar */}
      <Box
        sx={{ 
          position: 'fixed',
          top: 48,
          left: 0,
          right: 0,
          height: 64,
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          zIndex: 1000,
          borderBottom: '1px solid rgba(91, 155, 181, 0.2)'
        }}
      >
        {/* Logo and Title on the left */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            component="img"
            src="/images/Lukaria_logo_small.webp"
            alt="Lukaria Logo"
            sx={{
              width: 48,
              height: 48,
              objectFit: 'contain',
              display: { xs: 'none', sm: 'block' }
            }}
          />
          <Typography variant="h5" component="span" className="Serenity_logo">
            Serenity
          </Typography>
          <Typography variant="body1" component="span" className="serenity_post_script">
            by LuKaria
          </Typography>
        </Box>

        {/* Login Button on the right */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {!user && (
            <Box
              onClick={() => window.location.href = '/api/auth/login'}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#5B9BB5',
                color: '#ffffff',
                borderRadius: 1,
                cursor: 'pointer',
                textTransform: 'none',
                minWidth: { xs: 'auto', sm: '64px' },
                '&:hover': {
                  backgroundColor: '#3D7A94',
                }
              }}
            >
              <Login sx={{ fontSize: 20 }} />
              <Box>
                Sign-up/Login
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ backgroundColor: '#FFFFFF', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg" sx={{ mt: 16, mb: 4 }}>
          <Card sx={{ backgroundColor: '#ffffff', p: 4 }}>
            <Typography 
              variant="h3" 
              component="h1" 
              gutterBottom 
              textAlign="center" 
              sx={{ 
                color: '#5B9BB5',
                fontSize: '2rem',
                fontWeight: 400,
                fontFamily: 'Tahoma, sans-serif',
                mb: 4
              }}
            >
              Contact Us
            </Typography>

            <Box sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center' }}>
            {locations.map((loc) => (
              <Box key={loc.id || loc.name} sx={{
                backgroundColor: '#5B9BB5',
                p: 2,
                borderRadius: 2,
                mb: 3,
                textAlign: 'left',
              }}>
                <Place sx={{ fontSize: 40, color: '#5B9BB5', mb: 1, display: 'block', mx: 'auto' }} />
                <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 1, textAlign: 'center' }}>
                  {loc.name}
                </Typography>
                {loc.displayAddress ? (
                  <Typography variant="body1" sx={{ color: 'white', mb: 2, textAlign: 'center', lineHeight: 1.6 }}>
                    {loc.displayAddress}
                  </Typography>
                ) : null}
                {loc.hours ? (
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}>
                    <Schedule sx={{ fontSize: 22, color: '#5B9BB5', mt: 0.25 }} />
                    <Box>
                      <Typography variant="subtitle2" sx={{ color: '#5B9BB5', fontWeight: 600 }}>
                        Office hours
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'white' }}>
                        {loc.hours}
                      </Typography>
                    </Box>
                  </Box>
                ) : null}
                {loc.description ? (
                  <Typography variant="caption" sx={{ color: '#aaa', display: 'block', lineHeight: 1.5, mb: 2 }}>
                    {loc.description}
                  </Typography>
                ) : null}

                {loc.cid ? (
                  <Box 
                    component={loc.mapUrl ? 'a' : 'div'} 
                    href={loc.mapUrl || undefined}
                    target={loc.mapUrl ? '_blank' : undefined}
                    rel={loc.mapUrl ? 'noopener noreferrer' : undefined}
                    sx={{ 
                      display: 'block', 
                      width: '100%', 
                      height: '300px', 
                      borderRadius: '8px', 
                      overflow: 'hidden', 
                      mt: 2,
                      position: 'relative'
                    }}
                  >
                    {loc.mapUrl ? (
                      <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, cursor: 'pointer' }} />
                    ) : null}
                    <iframe 
                      width="100%" 
                      height="100%" 
                      style={{ border: 0 }} 
                      loading="lazy" 
                      allowFullScreen 
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://maps.google.com/maps?cid=${encodeURIComponent(loc.cid)}&z=10&output=embed`}
                      title={`Map: ${loc.name}`}
                    />
                  </Box>
                ) : null}
              </Box>
            ))}

            <Box sx={{ 
              backgroundColor: '#5B9BB5', 
              p: 0.625, 
              borderRadius: 2,
              mb: 3
            }}>
              <Email sx={{ 
                fontSize: 48, 
                color: '#5B9BB5', 
                mb: 2 
              }} />
              <Typography variant="h5" sx={{ 
                color: '#5B9BB5', 
                fontWeight: 600, 
                mb: 2 
              }}>
                Email Us
              </Typography>
              <Typography 
                variant="h6" 
                component="a"
                href={emailHref || `mailto:${email}`}
                sx={{ 
                  color: 'white',
                  fontFamily: 'monospace',
                  textDecoration: 'none',
                  cursor: 'pointer',
                  display: 'block',
                  '&:hover': {
                    color: '#5B9BB5',
                    textDecoration: 'underline'
                  }
                }}
              >
                {email}
              </Typography>
            </Box>

            <Box sx={{ 
              backgroundColor: '#5B9BB5', 
              p: 0.625, 
              borderRadius: 2,
              mb: 3
            }}>
              <Phone sx={{ 
                fontSize: 48, 
                color: '#5B9BB5', 
                mb: 2 
              }} />
              <Typography variant="h5" sx={{ 
                color: '#5B9BB5', 
                fontWeight: 600, 
                mb: 2 
              }}>
                Call Us
              </Typography>
              <Typography 
                variant="h6" 
                component="a"
                href={phoneTel || undefined}
                sx={{ 
                  color: 'white',
                  fontFamily: 'monospace',
                  textDecoration: 'none',
                  cursor: 'pointer',
                  display: 'block',
                  '&:hover': {
                    color: '#5B9BB5',
                    textDecoration: 'underline'
                  }
                }}
              >
                {phone}
              </Typography>
            </Box>

            <Box sx={{ 
              backgroundColor: '#5B9BB5', 
              p: 0.625, 
              borderRadius: 2,
              mb: 3
            }}>
              <WhatsApp sx={{ 
                fontSize: 48, 
                color: '#25D366', 
                mb: 2 
              }} />
              <Typography variant="h5" sx={{ 
                color: '#25D366', 
                fontWeight: 600, 
                mb: 2 
              }}>
                WhatsApp Us
              </Typography>
              <Typography 
                variant="h6" 
                component="a"
                href={whatsappHref || undefined}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ 
                  color: 'white',
                  fontFamily: 'monospace',
                  textDecoration: 'none',
                  cursor: 'pointer',
                  display: 'block',
                  '&:hover': {
                    color: '#25D366',
                    textDecoration: 'underline'
                  }
                }}
              >
                {phone}
              </Typography>
              <Typography variant="body2" sx={{ 
                color: '#5B9BB5', 
                mt: 2,
                fontStyle: 'italic'
              }}>
                Click to send a WhatsApp message
              </Typography>
            </Box>

            {address ? (
              <Box
                sx={{
                  backgroundColor: '#5B9BB5',
                  p: 2,
                  borderRadius: 2,
                  mb: 3,
                }}
              >
                <Place sx={{ fontSize: 40, color: '#5B9BB5', mb: 1 }} />
                <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: 600, mb: 1 }}>
                  Address
                </Typography>
                <Typography variant="body1" sx={{ color: 'white', whiteSpace: 'pre-wrap' }}>
                  {address}
                </Typography>
              </Box>
            ) : null}

            {review ? (
              <Box sx={{ 
                backgroundColor: '#5B9BB5', 
                p: 0.625, 
                borderRadius: 2,
                mt: 3
              }}>
                <Star sx={{ 
                  fontSize: 48, 
                  color: '#FFD700', 
                  mb: 2 
                }} />
                <Typography variant="h5" sx={{ 
                  color: '#FFD700', 
                  fontWeight: 600, 
                  mb: 2 
                }}>
                  {review.title || 'Review us on Google'}
                </Typography>
                {review.qrImageUrl ? (
                  <Box 
                    component="img"
                    src={review.qrImageUrl}
                    alt="Scan to leave a review"
                    sx={{
                      width: '120px',
                      height: '120px',
                      display: 'block',
                      mx: 'auto',
                      mb: 2,
                      borderRadius: 1,
                      backgroundColor: 'white',
                      p: 0.5
                    }}
                  />
                ) : null}
                <Typography 
                  variant="h6" 
                  component="a"
                  href={review.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ 
                    color: 'white',
                    fontFamily: 'monospace',
                    textDecoration: 'none',
                    cursor: 'pointer',
                    display: 'block',
                    '&:hover': {
                      color: '#FFD700',
                      textDecoration: 'underline'
                    }
                  }}
                >
                  {review.linkLabel || 'Leave a Review'}
                </Typography>
                {review.helpText ? (
                  <Typography variant="body2" sx={{ 
                    color: '#5B9BB5', 
                    mt: 2,
                    fontStyle: 'italic'
                  }}>
                    {review.helpText}
                  </Typography>
                ) : null}
              </Box>
            ) : null}
            </Box>
          </Card>
        </Container>
      </Box>
    </>
  );
}
