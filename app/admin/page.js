'use client';

import { useUser } from '@auth0/nextjs-auth0/client';
import { useAdminAccess } from '../../hooks/useAccessControl';
import { hasAnyRole } from '../../lib/roles';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import Header from '../../components/Header';
import {
  setSearchTerm,
  setStatusFilter,
  setPage,
  setRowsPerPage,
  setSelectedUser,
  setEditDialogOpen,
} from '../../store/slices/adminSlice';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Stack,
  Alert,
  CircularProgress,
  Grid,
  TextField,
  Paper,
  Avatar,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TablePagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Tooltip,
  Divider,
  FormGroup,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import {
  AdminPanelSettings,
  Search,
  FilterList,
  Edit,
  Email,
  Person,
  CalendarToday,
  Refresh,
  Security,
  PersonAdd,
  EventAvailable,
  DeleteOutline,
  Send,
  LockReset,
} from '@mui/icons-material';
import DoctorCalendarDialog from '../../components/DoctorCalendarDialog';

const ROLE_OPTIONS = ['Patient', 'Admin', 'Doctor'];

const CARD_EVEN = '#ffffff';
const CARD_ODD = '#EBF4F8';

export default function AdminPage() {
  const { user, isLoading, error } = useUser();
  const router = useRouter();
  const dispatch = useDispatch();

  useAdminAccess();
  const [mounted, setMounted] = useState(false);
  const [editRoles, setEditRoles] = useState([]);
  const [savingRoles, setSavingRoles] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoles, setInviteRoles] = useState(['Patient']);
  const [inviting, setInviting] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState(null);
  const [calendarUser, setCalendarUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [reinvitingId, setReinvitingId] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resettingPassword, setResettingPassword] = useState(false);

  const isAuthorized =
    user &&
    hasAnyRole(
      user.roles || user.groups || [],
      ['Admin', 'Doctor']
    );
  const isAdminUser = Boolean(
    user && hasAnyRole(user.roles || user.groups || [], ['Admin'])
  );
  const canConfigureDoctorCalendar = (targetUser) => {
    if (!hasAnyRole(targetUser?.roles || targetUser?.groups || [], ['Doctor'])) {
      return false;
    }
    if (isAdminUser) return true;
    return targetUser?.user_id === user?.sub;
  };

  const {
    users,
    totalUsers,
    start,
    limit,
    length,
    loading,
    error: errorMessage,
    searchTerm,
    statusFilter,
    page,
    rowsPerPage,
    sort,
    selectedUser,
    editDialogOpen,
  } = useSelector((state) => state.admin);

  const safePage = page ?? 0;
  const safeRowsPerPage = rowsPerPage ?? 10;
  const safeTotalUsers = totalUsers ?? 0;
  const safeSearchTerm = searchTerm ?? '';
  const safeStatusFilter = statusFilter ?? 'all';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user && isAuthorized) {
      dispatch({ type: 'admin/fetchUsers' });
    }
  }, [user, isAuthorized, safePage, safeRowsPerPage, safeSearchTerm, safeStatusFilter, sort, dispatch]);

  useEffect(() => {
    if (selectedUser) {
      setEditRoles(selectedUser.roles || selectedUser.groups || []);
    }
  }, [selectedUser]);

  const fetchUsers = () => {
    dispatch({ type: 'admin/fetchUsers' });
  };

  const handleSearchChange = (event) => {
    dispatch(setSearchTerm(event.target.value));
  };

  const handleStatusFilterChange = (event) => {
    dispatch(setStatusFilter(event.target.value));
  };

  const handleChangePage = (event, newPage) => {
    dispatch(setPage(newPage));
  };

  const handleChangeRowsPerPage = (event) => {
    dispatch(setRowsPerPage(parseInt(event.target.value, 10)));
  };

  const handleEditUser = (u) => {
    dispatch(setSelectedUser(u));
    dispatch(setEditDialogOpen(true));
  };

  const toggleEditRole = (role) => {
    setEditRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSaveRoles = async () => {
    if (!selectedUser?.user_id) return;
    setSavingRoles(true);
    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.user_id,
          updates: { roles: editRoles },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update roles');
      }
      dispatch(setEditDialogOpen(false));
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setSavingRoles(false);
    }
  };

  const openInvite = () => {
    setInviteEmail('');
    setInviteRoles(['Patient']);
    setInviteFeedback(null);
    setInviteOpen(true);
  };

  const toggleInviteRole = (role) => {
    setInviteRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleInviteUser = async () => {
    setInviting(true);
    setInviteFeedback(null);
    try {
      const response = await fetch('/api/admin/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          roles: inviteRoles.length ? inviteRoles : ['Patient'],
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to invite user');
      }
      setInviteFeedback({ type: 'success', message: data.message || 'Invitation sent' });
      fetchUsers();
      setTimeout(() => setInviteOpen(false), 1200);
    } catch (err) {
      setInviteFeedback({ type: 'error', message: err.message });
    } finally {
      setInviting(false);
    }
  };

  const handleReinviteUser = async (u) => {
    if (!u?.email) {
      setActionFeedback({ type: 'error', message: 'User has no email to reinvite' });
      return;
    }
    setReinvitingId(u.user_id);
    setActionFeedback(null);
    try {
      const roles = u.roles?.length ? u.roles : u.groups?.length ? u.groups : ['Patient'];
      const response = await fetch('/api/admin/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: u.email, roles }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to reinvite user');
      }
      setActionFeedback({
        type: 'success',
        message: data.message || `Reinvite sent to ${u.email}`,
      });
      fetchUsers();
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message });
    } finally {
      setReinvitingId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget?.user_id) return;
    setDeleting(true);
    setActionFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(deleteTarget.user_id)}`,
        { method: 'DELETE' }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete user');
      }
      setActionFeedback({
        type: 'success',
        message: data.message || 'User deleted. You can invite this email again.',
      });
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget?.user_id) return;
    setResettingPassword(true);
    setActionFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(resetTarget.user_id)}/reset-password`,
        { method: 'POST' }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send password reset');
      }
      setActionFeedback({
        type: 'success',
        message: data.message || `Password reset email sent to ${resetTarget.email}`,
      });
      setResetTarget(null);
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message });
    } finally {
      setResettingPassword(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getUserStatus = (u) => {
    if (u.blocked) return { status: 'Blocked', color: 'error' };
    if (u.email_verified) return { status: 'Verified', color: 'success' };
    return { status: 'Pending', color: 'warning' };
  };

  if (isLoading || !mounted) {
    return (
      <>
        <Header />
        <Container maxWidth={false} sx={{ mt: 8, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="h6" sx={{ mt: 2 }}>
            Loading user management...
          </Typography>
        </Container>
      </>
    );
  }

  if (!isAuthorized) {
    return (
      <>
        <Header />
        <Container maxWidth="lg" sx={{ mt: 8, textAlign: 'center' }}>
          <Alert severity="error" sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Access Denied
            </Typography>
            <Typography variant="body1">
              You do not have permission to access User Management. This area is
              restricted to doctors and administrators only.
            </Typography>
          </Alert>
          <Button
            variant="contained"
            onClick={() => router.push('/dashboard')}
            sx={{ mt: 2 }}
          >
            Return to Dashboard
          </Button>
        </Container>
      </>
    );
  }

  if (errorMessage && (!users || users.length === 0)) {
    return (
      <>
        <Header />
        <Container maxWidth="lg" sx={{ mt: 4 }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Unable to Load User Data
            </Typography>
            <Typography variant="body1" gutterBottom>
              {errorMessage}
            </Typography>
          </Alert>
          <Button variant="contained" onClick={fetchUsers} sx={{ mt: 2 }}>
            Retry
          </Button>
        </Container>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <Container maxWidth="lg" sx={{ mt: 8 }}>
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h2" component="h1" gutterBottom color="primary">
              Access Denied
            </Typography>
            <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
              Please log in to access User Management.
            </Typography>
            <Button
              href="/api/auth/login"
              variant="contained"
              size="large"
              startIcon={<AdminPanelSettings />}
              sx={{ textTransform: 'none' }}
            >
              Log In
            </Button>
          </Box>
        </Container>
      </>
    );
  }

  return (
    <>
      <Header />
      <Box sx={{ width: '100%', px: { xs: 2, sm: 3 }, mt: 3, mb: 4 }}>
        <Paper elevation={0} sx={{ p: 3, mb: 3, backgroundColor: '#F5FAFC', border: '1px solid rgba(91, 155, 181, 0.25)' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Avatar
                sx={{
                  width: 56,
                  height: 56,
                  mr: 2,
                  backgroundColor: '#5B9BB5',
                }}
              >
                <AdminPanelSettings sx={{ fontSize: 28 }} />
              </Avatar>
              <Box>
                <Typography
                  variant="h4"
                  component="h1"
                  sx={{
                    fontSize: { xs: '1.35rem', sm: '2rem' },
                    fontWeight: 600,
                    color: '#3D7A94',
                  }}
                >
                  User Management
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {safeTotalUsers} user{safeTotalUsers === 1 ? '' : 's'} • Roles
                  stored in MongoDB
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<PersonAdd />}
                onClick={openInvite}
                sx={{
                  textTransform: 'none',
                  backgroundColor: '#5B9BB5',
                  '&:hover': { backgroundColor: '#3D7A94' },
                }}
              >
                Invite user
              </Button>
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={fetchUsers}
                sx={{ textTransform: 'none', borderColor: '#5B9BB5', color: '#3D7A94' }}
              >
                Refresh
              </Button>
            </Box>
          </Box>
        </Paper>

        <Card elevation={0} sx={{ mb: 3, border: '1px solid rgba(91, 155, 181, 0.2)' }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  placeholder="Search by name, email, or user id..."
                  value={safeSearchTerm}
                  onChange={handleSearchChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={safeStatusFilter}
                    onChange={handleStatusFilterChange}
                    label="Status"
                  >
                    <MenuItem value="all">All Users</MenuItem>
                    <MenuItem value="verified">Verified</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="blocked">Blocked</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<FilterList />}
                  sx={{
                    textTransform: 'none',
                    height: '56px',
                    backgroundColor: '#5B9BB5',
                    '&:hover': { backgroundColor: '#3D7A94' },
                  }}
                  onClick={fetchUsers}
                >
                  Apply Filters
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {errorMessage && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage}
          </Alert>
        )}

        {actionFeedback && (
          <Alert
            severity={actionFeedback.type}
            sx={{ mb: 2 }}
            onClose={() => setActionFeedback(null)}
          >
            {actionFeedback.message}
          </Alert>
        )}

        <Box sx={{ width: '100%' }}>
          {loading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Loading users...
              </Typography>
            </Box>
          ) : users.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">No users found</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Users appear here after they log in with Auth0.
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={1.5} sx={{ width: '100%' }}>
              {users.map((u, index) => {
                const userStatus = getUserStatus(u);
                const roles = u.roles || u.groups || [];
                return (
                  <Paper
                    key={u.user_id}
                    elevation={0}
                    onDoubleClick={() =>
                      router.push(`/admin/user/${encodeURIComponent(u.user_id)}`)
                    }
                    sx={{
                      width: '100%',
                      p: { xs: 2, sm: 2.5 },
                      cursor: 'pointer',
                      backgroundColor: index % 2 === 0 ? CARD_EVEN : CARD_ODD,
                      border: '1px solid rgba(91, 155, 181, 0.2)',
                      borderRadius: 2,
                      transition: 'box-shadow 0.15s ease',
                      '&:hover': {
                        boxShadow: '0 4px 16px rgba(91, 155, 181, 0.18)',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        alignItems: { xs: 'flex-start', md: 'center' },
                        gap: 2,
                        width: '100%',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 220, flex: 1 }}>
                        <Avatar src={u.picture} sx={{ width: 48, height: 48, mr: 2 }}>
                          <Person />
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle1" fontWeight={600} noWrap>
                            {u.name || u.nickname || 'No name'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {u.user_id}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 180 }}>
                        <Email sx={{ fontSize: 18, mr: 1, color: '#5B9BB5' }} />
                        <Typography variant="body2" noWrap>
                          {u.email || '—'}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, flex: 1, minWidth: 160 }}>
                        <Chip
                          label={userStatus.status}
                          color={userStatus.color}
                          size="small"
                        />
                        {roles.length === 0 ? (
                          <Chip label="No roles" size="small" variant="outlined" />
                        ) : (
                          roles.map((role) => (
                            <Chip
                              key={role}
                              icon={<Security sx={{ fontSize: '14px !important' }} />}
                              label={role}
                              size="small"
                              sx={{
                                backgroundColor: 'rgba(91, 155, 181, 0.15)',
                                color: '#3D7A94',
                              }}
                            />
                          ))
                        )}
                      </Box>

                      <Box sx={{ minWidth: 140 }}>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Last login
                        </Typography>
                        <Typography variant="body2">
                          {formatDate(u.last_login)}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 150 }}>
                        <CalendarToday sx={{ fontSize: 16, mr: 1, color: '#5B9BB5' }} />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Created
                          </Typography>
                          <Typography variant="body2">
                            {formatDate(u.created_at)}
                          </Typography>
                        </Box>
                      </Box>

                      <Tooltip title="Edit roles">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditUser(u);
                          }}
                          sx={{ color: '#3D7A94' }}
                        >
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Reinvite (resend set-password / login email)">
                        <span>
                          <IconButton
                            size="small"
                            disabled={!u.email || reinvitingId === u.user_id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReinviteUser(u);
                            }}
                            sx={{ color: '#5B9BB5' }}
                          >
                            {reinvitingId === u.user_id ? (
                              <CircularProgress size={18} />
                            ) : (
                              <Send />
                            )}
                          </IconButton>
                        </span>
                      </Tooltip>
                      {isAdminUser && (
                        <Tooltip title="Reset password (email set-password link)">
                          <span>
                            <IconButton
                              size="small"
                              disabled={!u.email}
                              onClick={(e) => {
                                e.stopPropagation();
                                setResetTarget(u);
                              }}
                              sx={{ color: '#3D7A94' }}
                            >
                              <LockReset />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                      <Tooltip
                        title={
                          u.user_id === user?.sub
                            ? 'You cannot delete your own account'
                            : 'Delete user (Auth0 + app record)'
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={u.user_id === user?.sub}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(u);
                            }}
                            sx={{ color: '#C62828' }}
                          >
                            <DeleteOutline />
                          </IconButton>
                        </span>
                      </Tooltip>
                      {canConfigureDoctorCalendar(u) && (
                        <Tooltip
                          title={
                            isAdminUser && u.user_id !== user?.sub
                              ? 'Configure doctor calendar'
                              : 'My calendar'
                          }
                        >
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCalendarUser(u);
                            }}
                            sx={{ color: '#5B9BB5' }}
                          >
                            <EventAvailable />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Paper>
                );
              })}
            </Stack>
          )}

          <TablePagination
            component="div"
            count={safeTotalUsers}
            page={safePage}
            onPageChange={handleChangePage}
            rowsPerPage={safeRowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
            sx={{ mt: 1 }}
          />
        </Box>

        <Dialog
          open={editDialogOpen}
          onClose={() => dispatch(setEditDialogOpen(false))}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Edit User Roles</DialogTitle>
          <DialogContent>
            {selectedUser && (
              <Stack spacing={2.5} sx={{ mt: 1 }}>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    User
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedUser.name || selectedUser.nickname || selectedUser.email}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedUser.user_id}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Email
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedUser.email}
                  </Typography>
                </Box>
                <Divider />
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Roles (select all that apply)
                  </Typography>
                  <FormGroup>
                    {ROLE_OPTIONS.map((role) => (
                      <FormControlLabel
                        key={role}
                        control={
                          <Checkbox
                            checked={editRoles.includes(role)}
                            onChange={() => toggleEditRole(role)}
                          />
                        }
                        label={role}
                      />
                    ))}
                  </FormGroup>
                </Box>
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => dispatch(setEditDialogOpen(false))}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleSaveRoles}
              disabled={savingRoles || editRoles.length === 0}
              sx={{ backgroundColor: '#5B9BB5', '&:hover': { backgroundColor: '#3D7A94' } }}
            >
              {savingRoles ? 'Saving…' : 'Save Roles'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={Boolean(resetTarget)}
          onClose={() => !resettingPassword && setResetTarget(null)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Reset password</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Email a password reset link to{' '}
              <strong>{resetTarget?.email || resetTarget?.name || resetTarget?.user_id}</strong>?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              After they set a new password they will return to the Serenitì site
              (serenity.lukariagroup.com). This only works for Username-Password accounts
              (not Google-only users).
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setResetTarget(null)} disabled={resettingPassword}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleResetPassword}
              disabled={resettingPassword}
              sx={{ backgroundColor: '#5B9BB5', '&:hover': { backgroundColor: '#3D7A94' } }}
            >
              {resettingPassword ? 'Sending…' : 'Send reset email'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={Boolean(deleteTarget)}
          onClose={() => !deleting && setDeleteTarget(null)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Delete user</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Delete <strong>{deleteTarget?.name || deleteTarget?.email || deleteTarget?.user_id}</strong>
              {deleteTarget?.email ? ` (${deleteTarget.email})` : ''} from Auth0 and User Management?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              After delete you can invite this email again. Related clinical data in other collections
              is not removed.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleDeleteUser}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={inviteOpen} onClose={() => !inviting && setInviteOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Invite user</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Creates an Auth0 account (if needed) and emails a set-password link using your
                Invite email template and connected mailbox.
              </Typography>
              {inviteFeedback && (
                <Alert severity={inviteFeedback.type}>{inviteFeedback.message}</Alert>
              )}
              <TextField
                label="Email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                fullWidth
                required
                autoFocus
              />
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Roles
                </Typography>
                <FormGroup>
                  {ROLE_OPTIONS.map((role) => (
                    <FormControlLabel
                      key={role}
                      control={
                        <Checkbox
                          checked={inviteRoles.includes(role)}
                          onChange={() => toggleInviteRole(role)}
                        />
                      }
                      label={role}
                    />
                  ))}
                </FormGroup>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setInviteOpen(false)} disabled={inviting}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleInviteUser}
              disabled={inviting || !inviteEmail.trim() || inviteRoles.length === 0}
              sx={{ backgroundColor: '#5B9BB5', '&:hover': { backgroundColor: '#3D7A94' } }}
            >
              {inviting ? 'Sending…' : 'Send invite'}
            </Button>
          </DialogActions>
        </Dialog>

        <DoctorCalendarDialog
          open={Boolean(calendarUser)}
          user={calendarUser}
          onClose={() => setCalendarUser(null)}
          onSaved={() => fetchUsers()}
        />
      </Box>
    </>
  );
}
