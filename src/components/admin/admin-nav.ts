import {
  BookOpen,
  ClipboardList,
  FileUp,
  FolderTree,
  GraduationCap,
  LayoutDashboard,
  ScrollText,
  Settings,
  UploadCloud,
  Users,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { messages } from "@/lib/messages";

export interface AdminNavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

export interface AdminNavGroup {
  key: string;
  label: string;
  items: AdminNavItem[];
}

export function getAdminNavGroups(
  role: "super_admin" | "content_manager",
  reviewCount?: number,
): AdminNavGroup[] {
  const dashboard: AdminNavItem = {
    key: "dashboard",
    label: messages.adminNav.dashboard,
    href: "/admin",
    icon: LayoutDashboard,
  };
  const questions: AdminNavItem = {
    key: "questions",
    label: messages.adminNav.questions,
    href: "/admin/questions",
    icon: BookOpen,
  };
  const newUpload: AdminNavItem = {
    key: "newUpload",
    label: messages.adminNav.newUpload,
    href: "/admin/questions/new",
    icon: FileUp,
  };
  const courses: AdminNavItem = {
    key: "courses",
    label: messages.adminNav.courses,
    href: "/admin/courses",
    icon: GraduationCap,
  };

  if (role === "content_manager") {
    return [
      {
        key: "overview",
        label: messages.adminNav.overview,
        items: [dashboard],
      },
      {
        key: "content",
        label: messages.adminNav.content,
        items: [questions, newUpload, courses],
      },
    ];
  }

  const review: AdminNavItem = {
    key: "review",
    label: messages.adminNav.review,
    href: "/admin/review",
    icon: ClipboardList,
    badge: reviewCount,
  };

  return [
    {
      key: "overview",
      label: messages.adminNav.overview,
      items: [dashboard],
    },
    {
      key: "content",
      label: messages.adminNav.content,
      items: [
        questions,
        review,
        newUpload,
        courses,
        {
          key: "departments",
          label: messages.adminNav.departments,
          href: "/admin/departments",
          icon: FolderTree,
        },
        {
          key: "offerings",
          label: messages.adminNav.offerings,
          href: "/admin/offerings",
          icon: ScrollText,
        },
        {
          key: "imports",
          label: messages.adminNav.imports,
          href: "/admin/imports",
          icon: UploadCloud,
        },
      ],
    },
    {
      key: "users",
      label: messages.adminNav.users,
      items: [
        {
          key: "usersList",
          label: messages.adminNav.usersList,
          href: "/admin/users",
          icon: Users,
        },
        {
          key: "managers",
          label: messages.adminNav.managers,
          href: "/admin/managers",
          icon: UserCog,
        },
      ],
    },
    {
      key: "system",
      label: messages.adminNav.system,
      items: [
        {
          key: "settings",
          label: messages.adminNav.settings,
          href: "/admin/settings",
          icon: Settings,
        },
        {
          key: "audit",
          label: messages.adminNav.audit,
          href: "/admin/audit",
          icon: ScrollText,
        },
      ],
    },
  ];
}

export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
