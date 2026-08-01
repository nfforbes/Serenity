'use client';

import { useBookingUrl, DEFAULT_BOOKING_URL } from '../../hooks/useBookingUrl';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useState } from 'react';
import Script from 'next/script';
import SEO from '../../components/SEO';
import PublicTopMenu from '../../components/PublicTopMenu';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Grid,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
} from '@mui/material';
import {
  AttachMoney,
  CreditCard,
  CheckCircle,
  LocalHospital,
  Description,
  Info as InfoIcon,
  Login,
  LocalShipping,
  Payment,
} from '@mui/icons-material';

export default function InfoPageClient() {
  const { bookingUrl } = useBookingUrl();
  const { user } = useUser();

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
        title="Pricing | Mental Health Care Jamaica"
        description="Transparent pricing for physician-guided mental health care in Jamaica. Learn what Serenity by LuKaria virtual consultations include."
        keywords="mental health pricing Jamaica, virtual therapy consultation cost, doctor-guided mental health pricing, Dr. Kadria Fairclough"
        canonical="https://www.lukariagroup.com/info"
      />
      <PublicTopMenu currentPath="/info" />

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
        <Container maxWidth="lg" sx={{ mt: 18, mb: 6 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Button
              component="a"
              href={bookingUrl || DEFAULT_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              variant="contained"
              sx={{
                textTransform: 'none',
                backgroundColor: '#5B9BB5',
                color: '#ffffff',
                fontSize: '1.1rem',
                fontWeight: 600,
                px: 4,
                py: 1.5,
                mb: 3,
                '&:hover': {
                  backgroundColor: '#3D7A94',
                }
              }}
            >
              Book a No obligation appointment
            </Button>
          </Box>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography component="h1" variant="h3" gutterBottom sx={{ color: '#5B9BB5', fontFamily: 'sans-serif' }}>
              Membership and Pricing
            </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
            Transparent pricing for your mental health care journey
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {/* What's Included Card */}
          <Grid item xs={12}>
            <Card sx={{ backgroundColor: '#F5FAFC' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Description sx={{ fontSize: 40, color: '#5B9BB5', mr: 1 }} />
                  <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Serenity Member Benefits
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Medical Care
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        Monthly virtual appointments with licensed physician.
                      </Typography>
                    </Paper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Treatment Support
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        Physician-guided treatment plans, including medication when appropriate.
                      </Typography>
                    </Paper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Support
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        Personalized guidance from our patient care team through out your journey.
                      </Typography>
                    </Paper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Monitoring
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        Regular check-ins and progress monitoring to support safe, effective mental health care.
                      </Typography>
                    </Paper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Resources
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        Access to mental health education, coping resources, and suicide prevention information.
                      </Typography>
                    </Paper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6} md={4}>
                    <Paper elevation={2} sx={{ p: 2, backgroundColor: '#EBF4F8', height: '100%' }}>
                      <Typography variant="subtitle1" sx={{ color: '#5B9BB5', fontWeight: '600', mb: 1 }}>
                        Referral Program
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#5B9BB5' }}>
                        For each referral that starts the program receive an exclusive discount
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Pricing Card */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', backgroundColor: '#F5FAFC' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <AttachMoney sx={{ fontSize: 40, color: '#5B9BB5', mr: 1 }} />
                  <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Pricing Plans
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                
                <Paper elevation={3} sx={{ p: 3, mb: 3, backgroundColor: '#EBF4F8' }}>
                  <Typography variant="h4" sx={{ color: '#5B9BB5', fontWeight: 'bold', mb: 1, fontSize: '1.6rem' }}>
                    Comprehensive Mental Health Care Program
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                    All-inclusive monthly program
                  </Typography>
                  
                  <List dense>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Monthly physician appointments"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Medication included when clinically appropriate"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Support for depression, anxiety, and related concerns"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Personalized treatment plan"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Flat monthly fee for predictable care costs"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Discounts for Referring friends and family"
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5' }}
                      />
                    </ListItem>
                  </List>
                  
                  <Box sx={{ textAlign: 'center', mt: 3, pt: 2, borderTop: '1px solid #5B9BB5' }}>
                    <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: 'bold', mb: 1 }}>
                      Contact for Price
                    </Typography>
                    <Button
                      component="a"
                      href="/contact"
                      variant="outlined"
                      sx={{
                        borderColor: '#5B9BB5',
                        color: '#5B9BB5',
                        textTransform: 'none',
                        '&:hover': { borderColor: '#3D7A94', backgroundColor: 'rgba(183,148,31,0.08)' }
                      }}
                    >
                      Get in Touch
                    </Button>
                  </Box>
                </Paper>

               
              </CardContent>
            </Card>
          </Grid>

          {/* Payment Details Card */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', backgroundColor: '#F5FAFC' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <CreditCard sx={{ fontSize: 40, color: '#5B9BB5', mr: 1 }} />
                  <Typography variant="h5" sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Payment Details
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />

                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ color: '#5B9BB5', mb: 1 }}>
                    Accepted Payment Methods
                  </Typography>
                  <List dense>
                    <ListItem sx={{ alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ mt: 0.5 }}>
                        <CheckCircle sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Bank Transfer"
                        secondary={
                          <Box component="span" sx={{ display: 'block', mt: 1 }}>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Account Holder: LuKaria Professional Group Limited
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Bank Name: Scotiabank
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Branch: Constant Spring Road Branch
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Branch Transit: 21725
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Account Type: Chequing
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Account Number: 000081785
                            </Typography>
                          </Box>
                        }
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5', fontWeight: 600 }}
                      />
                    </ListItem>
                    <ListItem sx={{ alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ mt: 0.5 }}>
                        <LocalShipping sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Cash on Delivery"
                        secondary={
                          <Box component="span" sx={{ display: 'block', mt: 1 }}>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              Pay with cash when your order is delivered
                            </Typography>
                          </Box>
                        }
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5', fontWeight: 600 }}
                      />
                    </ListItem>
                    <ListItem sx={{ alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ mt: 0.5 }}>
                        <Payment sx={{ color: '#5B9BB5' }} />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Credit Cards"
                        secondary={
                          <Box component="span" sx={{ display: 'block', mt: 1 }}>
                            <Typography variant="caption" sx={{ display: 'block', color: '#5B9BB5' }}>
                              We accept all major credit cards.
                            </Typography>
                          </Box>
                        }
                        primaryTypographyProps={{ variant: 'body2', color: '#5B9BB5', fontWeight: 600 }}
                      />
                    </ListItem>
                  </List>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* CTA Section */}
          <Grid item xs={12}>
            <Paper 
              elevation={3} 
              sx={{ 
                p: 4, 
                textAlign: 'center', 
                backgroundColor: '#5B9BB5',
                backgroundImage: 'linear-gradient(135deg, #5B9BB5 0%, #3D7A94 100%)'
              }}
            >
              <Typography variant="h5" sx={{ color: '#000', fontWeight: '600', mb: 3 }}>
                Ready to Start Your Mental Health Journey?
              </Typography>
              <Button
                variant="contained"
                size="large"
                onClick={() => window.location.href = '/api/auth/login'}
                sx={{
                  backgroundColor: '#000',
                  color: '#5B9BB5',
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  textTransform: 'none',
                  '&:hover': {
                    backgroundColor: '#3D7A94',
                  }
                }}
              >
                Get Started Today
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}

