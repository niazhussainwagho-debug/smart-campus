"use server";

import {
  AdminStatus,
  NotificationType,
  UserRole,
  UserStatus,
} from "@/generated/prisma/enums";
import { revalidatePath } from "next/cache";
import { requireApprovedAdmin } from "@/lib/auth-helpers";
import { createUserNotification } from "@/lib/notifications";
import { sendCampusEmail } from "@/lib/password-reset-email";
import { isValidVerificationDocumentSet } from "@/lib/verification-documents";
import { prisma } from "@/lib/prisma";

export type AdminReviewResult = {
  ok: boolean;
  message: string;
};

export async function reviewAdminRequestAction(
  formData: FormData,
): Promise<AdminReviewResult> {
  await requireApprovedAdmin();

  const idValue = formData.get("id");
  const decisionValue = formData.get("decision");
  const id = typeof idValue === "string" ? idValue.trim() : "";
  if (
    !id ||
    id.length > 191 ||
    (decisionValue !== AdminStatus.APPROVED &&
      decisionValue !== AdminStatus.REJECTED)
  ) {
    return {
      ok: false,
      message: "A valid request and decision are required.",
    };
  }

  const candidate = await prisma.user.findFirst({
    where: {
      id,
      status: UserStatus.PENDING_VERIFICATION,
    },
    select: {
      name: true,
      email: true,
      role: true,
      verificationDocumentFiles: {
        select: { documentType: true },
      },
    },
  });
  if (!candidate) {
    return {
      ok: false,
      message: "This account is no longer pending verification.",
    };
  }
  const documentTypes = candidate.verificationDocumentFiles.map(
    ({ documentType }) => documentType,
  );
  if (!isValidVerificationDocumentSet(candidate.role, documentTypes)) {
    return {
      ok: false,
      message: "This request is missing required verification documents.",
    };
  }

  let updated = false;
  try {
    updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.user.updateMany({
        where: {
          id,
          status: UserStatus.PENDING_VERIFICATION,
          role: candidate.role,
        },
        data:
          decisionValue === AdminStatus.APPROVED
            ? {
                status: UserStatus.APPROVED,
                ...(candidate.role === UserRole.ADMIN
                  ? { adminStatus: AdminStatus.APPROVED }
                  : {}),
              }
            : {
                status: UserStatus.REJECTED,
                ...(candidate.role === UserRole.ADMIN
                  ? { adminStatus: AdminStatus.REJECTED }
                  : {}),
              },
      });
      if (result.count === 0) return false;

      const approved = decisionValue === AdminStatus.APPROVED;
      await createUserNotification(
        {
          userId: id,
          title: approved ? "Account approved" : "Account request rejected",
          message: approved
            ? "Your account has been approved. You can now access your campus dashboard."
            : "Your account request was rejected. Contact the campus administration if you need more information.",
          type: NotificationType.ACCOUNT,
          link: approved
            ? candidate.role === UserRole.ADMIN
              ? "/admin"
              : "/profile"
            : "/login",
        },
        transaction,
      );
      return true;
    });
  } catch (error) {
    const detail = error instanceof Error ? error.name : "UnknownError";
    console.error(`Account review failed (${detail}).`);
    return {
      ok: false,
      message: "Could not save the account review or its notification. Please try again.",
    };
  }
  if (!updated) {
    return {
      ok: false,
      message: "This admin request was already reviewed.",
    };
  }

  revalidatePath("/admin/requests");
  revalidatePath("/admin");
  revalidatePath("/admin/timetable");
  revalidatePath("/verification");

  if (decisionValue === AdminStatus.REJECTED) {
    try {
      await sendCampusEmail(
        candidate.email,
        "CAMPUS.OS account verification update",
        `Hello ${candidate.name},\n\nYour CAMPUS.OS account request was not approved. Contact the campus administration for more information.`,
      );
    } catch (error) {
      const detail = error instanceof Error ? error.name : "UnknownError";
      console.error(`Account rejection email failed (${detail}).`);
      return {
        ok: true,
        message:
          "Account verification rejected, but the notification email could not be sent. Please contact the applicant directly.",
      };
    }
  }

  return {
    ok: true,
    message:
      decisionValue === AdminStatus.APPROVED
        ? "Account verification approved."
        : "Account verification rejected and notification email sent.",
  };
}
