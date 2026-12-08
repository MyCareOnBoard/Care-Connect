export const Routes = {
    root: "/",
    // Public policy pages, reachable signed in or out.
    legal: {
        privacy: "/privacy",
        terms: "/terms",
        cookies: "/cookies",
    },
    app: {
        user: {
            dashboard: "/user/dashboard",
            network: "/user/network",
            messages: "/user/messages",
            jobs: "/user/jobs",
            applications: "/user/applications",
            marketplace: "/user/market-place",
            schedule: "/user/schedule",
            telehealth: "/user/tele-health",
            profile: "/user/profile",
            viewProfile: (id: string) => `/user/profile/${id}`,
            settings: "/user/settings",
            // AI-generated general wellness tips. Always shown with a disclaimer.
            healthTips: "/user/health-tips",
            // Clinical layer. Professionals share the /user/* prefix, exactly as
            // they do for /user/schedule — there is no /professional/* prefix.
            healthProfile: "/user/health-profile",
            records: "/user/records",
            clientRecords: (clientId: string) => `/user/records/${clientId}`,
            followUps: "/user/follow-ups",
            // Cowry reward economy.
            cowryWallet: "/user/cowry",
            cowryHistory: "/user/cowry/history",
            cowryEarn: "/user/cowry/earn",
            cowryRedeem: "/user/cowry/redeem",
            cowryBuy: "/user/cowry/buy",
            cowryCreator: "/user/cowry/creator",
            cowryWithdraw: "/user/cowry/withdraw",
        },
        // Operator area. Separate prefix, separate guard, separate shell — an account here
        // has no member view, and a member has no business here.
        admin: {
            cowry: "/admin/cowry",
            videoTest: "/admin/video-test",
        },
        agency: {
            dashboard: "/agency/dashboard",
            network: "/agency/network",
            messages: "/agency/messages",
            jobs: "/agency/jobs",
            applications: "/agency/applications",
            marketplace: "/agency/market-place",
            telehealth: "/agency/tele-health",
            telehealthBookings: "/agency/tele-health/bookings",
            serviceAnalytics: (id: string) => `/agency/tele-health/${id}/analytics`,
            profile: "/agency/profile",
            viewProfile: (id: string) => `/agency/profile/${id}`,
            settings: "/agency/settings",
        },
    },
    auth: {
        login: "/auth/login",
        signup: "/auth/signup",
        mfaChallenge: "/auth/mfa-challenge",
        verifyContact: "/auth/verify-contact",
        joinType: "/auth/join-type",
        profession: "/auth/profession",
        certifications: "/auth/certifications",
        documents: "/auth/documents",
        professionalInvite: "/auth/professional-invite",
        professionalAvailability: "/auth/professional-availability",
        welcome: "/auth/welcome",
        organizationName: "/auth/organization-name",
        organizationType: "/auth/organization-type",
        organizationInterests: "/auth/organization-interests",
        forgotPassword: "/auth/forgot-password",
        resetPassword: "/auth/reset-password",
    },
};
