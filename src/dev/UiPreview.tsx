import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import add from '@/assets/add.svg';
import avatar from '@/assets/preview-avatar.png';
import dividerStart from '@/assets/auth-divider-start.svg';
import dividerEnd from '@/assets/auth-divider-end.svg';
import email from '@/assets/email.svg';
import google from '@/assets/google.svg';
import lock from '@/assets/lock.svg';
import { AuthLayout } from '@/layouts/AuthLayout';
import { navigationLabels } from '@/layouts/Navbar';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Dropdown,
  Input,
  Modal,
  Select,
  Spinner,
  StateMessage,
  Tabs,
} from '@/shared/ui';
import styles from './UiPreview.module.css';

const path = '/__ui';
const options = [
  { value: 'all', label: 'All Projects' },
  { value: 'one', label: 'Project one' },
  { value: 'two', label: 'Project two' },
];
const items = navigationLabels.map((label) => ({
  label,
  to: path + '?nav=' + label,
}));
const variants = ['primary', 'outline', 'secondary'] as const;

export default function UiPreview() {
  const [params] = useSearchParams();
  const [selection, setSelection] = useState('all');
  const [dialog, setDialog] = useState<
    'specimen' | 'search' | 'notifications'
  >();
  const nav =
    navigationLabels.find((label) => label === params.get('nav')) ??
    'Dashboard';

  if (params.get('view') === 'auth') {
    return (
      <AuthLayout
        languageControl={
          <Select label="Language" variant="compact" defaultValue="en">
            <option value="en">English</option>
            <option value="ar">Arabic</option>
            <option value="fr">French</option>
          </Select>
        }
      >
        <div className={styles.authSpecimen}>
          <div>
            <h1>Sign In</h1>
            <p>Welcome back, you’ve been missed!</p>
          </div>
          <Button
            variant="provider"
            fullWidth
            startIcon={<img src={google} alt="" />}
          >
            Sign With Google
          </Button>
          <div className={styles.divider}>
            <span>
              <img src={dividerStart} alt="" />
            </span>
            OR
            <span>
              <img src={dividerEnd} alt="" />
            </span>
          </div>
          <Input
            label="Email"
            type="email"
            autoComplete="off"
            placeholder="Your Email"
            startIcon={<img src={email} alt="" />}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="off"
            placeholder="Password"
            startIcon={<img src={lock} alt="" />}
          />
          <div className={styles.authRow}>
            <Checkbox label="Remember Me" defaultChecked />
            <Link to={path}>Forget Password?</Link>
          </div>
          <Button fullWidth className={styles.authButton}>
            Log in
          </Button>
          <p>
            Don’t have an account yet? <Link to={path}>Sign Up</Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <WorkspaceLayout
      navbar={{
        brandTo: path,
        items,
        active: nav,
        onSearch: () => setDialog('search'),
        onNotifications: () => setDialog('notifications'),
        profile: {
          name: 'Mohamed Salah',
          subtitle: 'UI/UX',
          avatarSrc: avatar,
          to: path + '?view=profile',
        },
      }}
    >
      <div className={styles.heading}>
        <h1>Shared UI preview</h1>
        <Link to={path + '?view=auth'}>Auth layout specimen</Link>
      </div>
      <div className={styles.grid}>
        <Card className={styles.panel}>
          <h2>Buttons</h2>
          {variants.map((variant) => (
            <div key={variant} className={styles.inline}>
              <Button
                variant={variant}
                endIcon={variant === 'primary' && <img src={add} alt="" />}
              >
                New entry
              </Button>
              <Button variant={variant} disabled>
                Inactive
              </Button>
            </div>
          ))}
          <Button iconOnly aria-label="Add">
            <img src={add} alt="" />
          </Button>
        </Card>
        <Card className={styles.panel}>
          <h2>Form controls</h2>
          <Input
            label="Email"
            type="email"
            placeholder="Your Email"
            startIcon={<img src={email} alt="" />}
          />
          <Input label="Project name" error="Enter a project name." />
          <Checkbox label="Remember Me" defaultChecked />
          <Select label="Language" defaultValue="en">
            <option value="en">English</option>
            <option value="fr">French</option>
          </Select>
        </Card>
        <Card className={styles.panel}>
          <h2>Badges and avatars</h2>
          <div className={styles.inline}>
            <Badge tone="danger">High</Badge>
            <Badge tone="warning">Medium</Badge>
            <Badge tone="success">Low</Badge>
            <Badge tone="info">In progress</Badge>
            <Badge>Pending</Badge>
          </div>
          <div className={styles.inline}>
            <Avatar name="Mohamed Salah" src={avatar} />
            <Avatar name="CollabSpace" size="small" />
          </div>
          <h2>Overlays and tabs</h2>
          <Dropdown
            label="Project filter"
            value={selection}
            onChange={setSelection}
            options={options}
          />
          <Tabs
            label="Project specimen"
            items={[
              { id: 'overview', label: 'Overview', content: 'Overview panel' },
              { id: 'tasks', label: 'Tasks', content: 'Tasks panel' },
              { id: 'teams', label: 'Teams', content: 'Teams panel' },
            ]}
          />
          <Button variant="outline" onClick={() => setDialog('specimen')}>
            Open dialog
          </Button>
        </Card>
        <Card className={styles.panel}>
          <h2>Feedback states</h2>
          <Spinner label="Loading specimen" />
          <StateMessage kind="loading" title="Loading" />
          <StateMessage kind="empty" title="No results" />
          <StateMessage kind="error" title="Couldn’t load" />
        </Card>
      </div>
      <Modal
        open={!!dialog}
        title={
          dialog === 'search'
            ? 'Search'
            : dialog === 'notifications'
              ? 'Notifications'
              : 'Dialog specimen'
        }
        onClose={() => setDialog(undefined)}
      >
        {dialog === 'search' ? (
          <Input label="Search" placeholder="Search" />
        ) : dialog === 'notifications' ? (
          <StateMessage kind="empty" title="No notifications" />
        ) : (
          <Button onClick={() => setDialog(undefined)}>Done</Button>
        )}
      </Modal>
    </WorkspaceLayout>
  );
}
