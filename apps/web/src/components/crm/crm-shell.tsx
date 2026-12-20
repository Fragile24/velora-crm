"use client";

import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import {
  CheckIcon,
  ChevronDownIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PlusIcon,
  RefreshCwIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  Fragment,
  Suspense,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";

const CreateOrganizationDialog = dynamic(
  () =>
    import("@/features/organization/components/create-organization-dialog").then(
      (mod) => mod.CreateOrganizationDialog,
    ),
  { ssr: false },
);

const CrmShellActiveContext = createContext(false);

function isBareRoute(pathname: string): boolean {
  if (
    pathname.startsWith("/signin") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/invite") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/legal") ||
    pathname.startsWith("/coming-soon")
  ) {
    return true;
  }
  return pathname.endsWith("/print");
}

export function AppShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isBareRoute(pathname)) {
    return <>{children}</>;
  }
  return <CrmShell>{children}</CrmShell>;
}
import { BrandMark } from "./brand-mark";
import { ComingSoonView } from "./coming-soon-view";
import { CrmAvatar } from "./crm-avatar";
import { ActiveRouteTitle, SidebarNavList } from "./sidebar-nav";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggleButton } from "./theme-toggle";

const SIDEBAR_STORAGE_KEY = "velora:sidebar-collapsed";
const sidebarListeners = new Set<() => void>();
let inMemoryCollapsed: boolean | null = null;

const shellHydratedListeners = new Set<() => void>();
let isShellHydrated = false;

function subscribeShellHydrated(listener: () => void): () => void {
  shellHydratedListeners.add(listener);
  return () => shellHydratedListeners.delete(listener);
}

function getShellHydratedClient(): boolean {
  return isShellHydrated;
}

function getShellHydratedServer(): boolean {
  return false;
}

function subscribeSidebar(listener: () => void): () => void {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

function getClientSidebarCollapsed(): boolean {
  if (inMemoryCollapsed !== null) return inMemoryCollapsed;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerSidebarCollapsed(): boolean {
  return false;
}

export function CrmShell({ children }: { children: ReactNode }) {
  const insideShell = useContext(CrmShellActiveContext);
  if (insideShell) {
    return <>{children}</>;
  }
  return (
    <CrmShellActiveContext.Provider value={true}>
      <CrmShellInner>{children}</CrmShellInner>
    </CrmShellActiveContext.Provider>
  );
}

function CrmShellInner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    tenantSlug,
    activeTenant,
    tenants,
    currentActor,
    authStatus,
    workspaceError,
    entitlementsStatus,
    retryEntitlements,
    releaseStatus,
    releaseLoaded,
    sessionChecked,
    sessionUser,
    setTenantSlug,
    retryWorkspace,
    signOut,
  } = useTenant();
  const { t, tr } = useI18n();
  const preLaunchBlocked = Boolean(
    releaseLoaded && releaseStatus && !releaseStatus.isReleased,
  );
  const isBlockedByPreLaunch = Boolean(
    preLaunchBlocked && !sessionUser?.isPlatformAdmin,
  );
  const isPreLaunchAdminPreview = Boolean(
    preLaunchBlocked && sessionUser?.isPlatformAdmin,
  );
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getClientSidebarCollapsed,
    getServerSidebarCollapsed,
  );
  const shellHydrated = useSyncExternalStore(
    subscribeShellHydrated,
    getShellHydratedClient,
    getShellHydratedServer,
  );

  useEffect(() => {
    if (!isShellHydrated) {
      isShellHydrated = true;
      for (const listener of shellHydratedListeners) {
        listener();
      }
    }
  }, []);

  useEffect(() => {
    if (!shellHydrated || !releaseLoaded || !sessionChecked) return;
    if (isBlockedByPreLaunch) return;
    if (authStatus === "unauthenticated") {
      router.replace("/signin");
      return;
    }
    if (authStatus === "authenticated" && sessionUser) {
      if (
        (sessionUser.isPlatformAdmin || sessionUser.isBillingReviewer) &&
        tenants.length === 0 &&
        !pathname.startsWith("/platform-admin")
      ) {
        router.replace("/platform-admin");
      } else if (
        !sessionUser.onboardingCompletedAt &&
        !(
          (sessionUser.isPlatformAdmin || sessionUser.isBillingReviewer) &&
          pathname.startsWith("/platform-admin")
        )
      ) {
        router.replace("/onboarding");
      }
    }
  }, [
    authStatus,
    isBlockedByPreLaunch,
    pathname,
    releaseLoaded,
    router,
    sessionChecked,
    sessionUser,
    shellHydrated,
    tenants.length,
  ]);

  const handleSignOut = async () => {
    await signOut();
    router.replace("/signin");
  };

  if (!shellHydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)]">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <p className="text-sm font-medium text-[var(--text-muted)]">
            {t("header.loadingWorkspace")}
          </p>
        </div>
      </div>
    );
  }

  if (releaseLoaded && sessionChecked && isBlockedByPreLaunch) {
    return <ComingSoonView status={releaseStatus} />;
  }

  if (
    authStatus === "authenticated" &&
    (sessionUser?.isPlatformAdmin || sessionUser?.isBillingReviewer) &&
    !currentActor &&
    pathname.startsWith("/platform-admin")
  ) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <header className="crm-topbar no-print sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:px-7">
          <Link
            href="/platform-admin"
            className="flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <BrandMark className="h-8 w-8" />
            <span className="truncate">Velora CRM</span>
            <span
              aria-hidden="true"
              className="hidden text-[var(--border-strong)] sm:inline"
            >
              /
            </span>
            <span className="hidden truncate font-medium text-[var(--text-muted)] sm:inline">
              Platform Admin
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
            >
              <LogOutIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("header.signOut")}</span>
            </button>
          </div>
        </header>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    );
  }

  if (workspaceError && !currentActor) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--text-primary)]">
        <div
          role="alert"
          className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-7"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <BrandMark className="h-7 w-7" />
            <span>Velora CRM</span>
          </div>
          <h1 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
            {tr(
              "Could not load your workspace",
              "Không thể tải không gian làm việc",
            )}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-[var(--text-muted)]">
            {workspaceError}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={retryWorkspace}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
              <span>{tr("Try again", "Thử lại")}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
            >
              <LogOutIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {authStatus === "authenticated"
                  ? t("header.signOut")
                  : tr("Go to sign in", "Đến trang đăng nhập")}
              </span>
            </button>
            {sessionUser?.isPlatformAdmin ? (
              <Link
                href="/platform-admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] no-underline hover:bg-[var(--surface-control-hover)]"
              >
                <span>Platform Admin</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (
    authStatus === "authenticated" &&
    sessionUser &&
    !currentActor &&
    tenants.length === 0 &&
    !tenantSlug &&
    !pathname.startsWith("/platform-admin") &&
    !isBlockedByPreLaunch
  ) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--text-primary)]">
        <div className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <BrandMark className="h-7 w-7" />
            <span>Velora CRM</span>
          </div>
          <h1 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
            {tr("No active workspace", "Chưa có không gian làm việc")}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-[var(--text-muted)]">
            {sessionUser?.isPlatformAdmin
              ? tr(
                  "Your account is not an active member of any workspace. Create a new workspace to continue, or ask an administrator to add you.",
                  "Tài khoản của bạn chưa là thành viên đang hoạt động của không gian làm việc nào. Hãy tạo không gian làm việc mới để tiếp tục hoặc nhờ quản trị viên thêm bạn.",
                )
              : tr(
                  "Your account is not an active member of any workspace. Ask a platform administrator to add you to a workspace.",
                  "Tài khoản của bạn chưa là thành viên đang hoạt động của không gian làm việc nào. Hãy nhờ quản trị viên nền tảng thêm bạn vào một không gian làm việc.",
                )}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {sessionUser?.isPlatformAdmin ? (
              <button
                type="button"
                onClick={() => setCreateOrgOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
              >
                <PlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>{t("header.newOrg")}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
            >
              <LogOutIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t("header.signOut")}</span>
            </button>
          </div>
          {sessionUser?.isPlatformAdmin && createOrgOpen ? (
            <CreateOrganizationDialog
              open={createOrgOpen}
              onOpenChange={setCreateOrgOpen}
            />
          ) : null}
        </div>
      </div>
    );
  }

  if (authStatus !== "authenticated" || !currentActor) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)]">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <p className="text-sm font-medium text-[var(--text-muted)]">
            {t("header.loadingWorkspace")}
          </p>
        </div>
      </div>
    );
  }

  const toggleCollapsed = () => {
    const next = !collapsed;
    inMemoryCollapsed = next;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors in restricted contexts
    }
    for (const listener of sidebarListeners) {
      listener();
    }
  };

  const workspaceItems = tenants.map((item) => ({
    value: item.slug,
    label: item.name,
  }));

  const workspaceSwitcher =
    workspaceItems.length > 0 ? (
      <Select
        items={workspaceItems}
        value={tenantSlug}
        onValueChange={(next) => {
          if (typeof next === "string" && next) setTenantSlug(next);
        }}
      >
        <SelectTrigger
          aria-label={tr("Active workspace", "Không gian làm việc hiện tại")}
          className="flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)]"
        >
          <span className="truncate">
            <SelectValue />
          </span>
          <ChevronDownIcon
            className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
            aria-hidden="true"
          />
        </SelectTrigger>
        <SelectContent
          sideOffset={4}
          className="min-w-48 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1"
        >
          {workspaceItems.map((ws) => (
            <SelectItem
              key={ws.value}
              value={ws.value}
              className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-[var(--text-secondary)] data-highlighted:bg-[var(--surface-hover)] data-highlighted:text-[var(--text-primary)]"
            >
              {ws.label}
              <SelectItemIndicator>
                <CheckIcon
                  className="h-4 w-4 text-[var(--accent-text)]"
                  aria-hidden="true"
                />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ) : (
      <div className="truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs font-medium text-[var(--text-muted)]">
        {t("header.workspace")}: {tenantSlug}
      </div>
    );

  return (
    <div className="flex min-h-dvh bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <aside
        aria-label={tr("Primary sidebar", "Thanh điều hướng chính")}
        className={`crm-sidebar no-print sticky top-0 hidden h-dvh shrink-0 flex-col md:flex ${
          collapsed ? "w-[68px]" : "w-60"
        }`}
      >
        <div
          className={`flex h-14 shrink-0 items-center border-b border-[var(--border-subtle)] px-3 ${
            collapsed ? "justify-center" : "justify-between gap-2"
          }`}
        >
          <Link
            href="/"
            aria-label="Velora CRM"
            className="flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <BrandMark className="h-8 w-8" />
            {!collapsed ? <span className="truncate">Velora CRM</span> : null}
          </Link>

          {!collapsed ? (
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={toggleCollapsed}
                aria-label={tr("Collapse sidebar", "Thu gọn thanh bên")}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftCloseIcon className="h-4 w-4" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={8}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {tr("Collapse sidebar", "Thu gọn thanh bên")}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>

        {!collapsed ? (
          <div className="flex items-center gap-1.5 border-b border-[var(--border-subtle)] p-2.5">
            <div className="min-w-0 flex-1">{workspaceSwitcher}</div>
            {sessionUser?.isPlatformAdmin ? (
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  onClick={() => setCreateOrgOpen(true)}
                  aria-label={t("header.newOrg")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
                >
                  <PlusIcon className="h-4 w-4" aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={8}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                >
                  {t("header.newOrg")}
                </TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 border-b border-[var(--border-subtle)] py-2.5">
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={toggleCollapsed}
                aria-label={tr("Expand sidebar", "Mở rộng thanh bên")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftOpenIcon className="h-4 w-4" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={8}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {tr("Expand sidebar", "Mở rộng thanh bên")}
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        <Suspense fallback={<div className="flex-1" />}>
          <SidebarNavList collapsed={collapsed} />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="crm-topbar no-print sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:px-7">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="md:hidden">
              <Drawer
                side="left"
                open={mobileMenuOpen}
                onOpenChange={setMobileMenuOpen}
              >
                <DrawerTrigger
                  aria-label={tr("Open navigation menu", "Mở menu điều hướng")}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                >
                  <MenuIcon className="h-4 w-4" aria-hidden="true" />
                </DrawerTrigger>
                <DrawerBackdrop className="fixed inset-0 bg-slate-950/50" />
                <DrawerContent className="flex h-dvh w-72 max-w-[82vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-sidebar)] text-[var(--text-primary)] shadow-2xl">
                  <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
                    <DrawerTitle className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <BrandMark className="h-7 w-7" />
                      Velora CRM
                    </DrawerTitle>
                    <DrawerClose
                      aria-label={tr("Close navigation menu", "Đóng menu điều hướng")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                    >
                      <XIcon className="h-4 w-4" aria-hidden="true" />
                    </DrawerClose>
                  </div>
                  <div className="flex items-center gap-1.5 border-b border-[var(--border-subtle)] p-3">
                    <div className="min-w-0 flex-1">{workspaceSwitcher}</div>
                    {sessionUser?.isPlatformAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setCreateOrgOpen(true);
                        }}
                        aria-label={t("header.newOrg")}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                      >
                        <PlusIcon className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                  <Suspense fallback={<div className="flex-1" />}>
                    <SidebarNavList
                      onNavigate={() => setMobileMenuOpen(false)}
                    />
                  </Suspense>
                </DrawerContent>
              </Drawer>
            </div>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate font-medium text-[var(--text-muted)] sm:inline">
                {activeTenant?.name ?? tenantSlug}
              </span>
              <span
                aria-hidden="true"
                className="hidden text-[var(--border-strong)] sm:inline"
              >
                /
              </span>
              <span className="truncate font-semibold text-[var(--text-primary)]">
                <Suspense fallback={<span>Velora CRM</span>}>
                  <ActiveRouteTitle />
                </Suspense>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Menu
              onAction={(value) => {
                if (value === "signout") {
                  return handleSignOut();
                }
                return undefined;
              }}
            >
              <MenuTrigger
                aria-label={t("header.accountMenu")}
                className="inline-flex h-8 max-w-56 items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
              >
                <CrmAvatar
                  src={currentActor.avatarUrl}
                  name={currentActor.name}
                  size="xs"
                />
                <span className="hidden truncate sm:inline">
                  {currentActor.name}
                </span>
                <ChevronDownIcon
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </MenuTrigger>
              <MenuContent
                align="end"
                sideOffset={6}
                className="min-w-56 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1 shadow-lg"
              >
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {currentActor.name}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {currentActor.email}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[var(--accent-text)]">
                    {currentActor.roleName}
                  </p>
                </div>
                <MenuSeparator className="my-1 h-px bg-[var(--border-subtle)]" />
                <MenuItem
                  render={<Link href="/account" />}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-[var(--text-secondary)] data-highlighted:bg-[var(--surface-hover)] data-highlighted:text-[var(--text-primary)]"
                >
                  <UserRoundIcon className="h-4 w-4" aria-hidden="true" />
                  {t("header.myAccount")}
                </MenuItem>
                <MenuItem
                  render={<Link href="/support" />}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-[var(--text-secondary)] data-highlighted:bg-[var(--surface-hover)] data-highlighted:text-[var(--text-primary)]"
                >
                  <LifeBuoyIcon className="h-4 w-4" aria-hidden="true" />
                  {t("header.contactSupport")}
                </MenuItem>
                <MenuSeparator className="my-1 h-px bg-[var(--border-subtle)]" />
                <MenuItem
                  value="signout"
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <LogOutIcon className="h-4 w-4" aria-hidden="true" />
                  {t("header.signOut")}
                </MenuItem>
              </MenuContent>
            </Menu>

            <LanguageSwitcher />
            <ThemeToggleButton />
          </div>
        </header>

        <main className="flex min-w-0 flex-1 flex-col">
          {isPreLaunchAdminPreview ? (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8">
              <span>
                {tr(
                  "Pre-launch mode: visitors currently see the Coming Soon page.",
                  "Chế độ trước ra mắt: khách truy cập đang thấy trang Sắp ra mắt.",
                )}
              </span>
              <div className="flex items-center gap-3 font-medium">
                <Link
                  href="/coming-soon"
                  className="text-amber-900 underline underline-offset-2 hover:text-amber-950"
                >
                  {tr("Preview", "Xem trước")}
                </Link>
                <Link
                  href="/platform-admin"
                  className="text-amber-900 underline underline-offset-2 hover:text-amber-950"
                >
                  {tr("Release switch", "Mở công tắc phát hành")}
                </Link>
              </div>
            </div>
          ) : null}
          {entitlementsStatus === "error" ? (
            <div
              role="alert"
              className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 sm:mx-6 lg:mx-8"
            >
              <span>
                {tr(
                  "Plan details could not be loaded. Some features may be unavailable.",
                  "Không thể tải thông tin gói dịch vụ. Một số tính năng có thể tạm thời không khả dụng.",
                )}
              </span>
              <button
                type="button"
                onClick={retryEntitlements}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 text-xs font-medium text-amber-900 hover:bg-amber-50"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr("Try again", "Thử lại")}</span>
              </button>
            </div>
          ) : null}
          {workspaceError ? (
            <div
              role="alert"
              className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 sm:mx-6 lg:mx-8"
            >
              <span>{workspaceError}</span>
              <button
                type="button"
                onClick={retryWorkspace}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr("Try again", "Thử lại")}</span>
              </button>
            </div>
          ) : null}
          <Fragment key={tenantSlug}>{children}</Fragment>
        </main>
      </div>

      {sessionUser?.isPlatformAdmin && createOrgOpen ? (
        <CreateOrganizationDialog
          open={createOrgOpen}
          onOpenChange={setCreateOrgOpen}
        />
      ) : null}
    </div>
  );
}
