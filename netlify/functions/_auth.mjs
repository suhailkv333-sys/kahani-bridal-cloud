
export function requireUser(context) {
  const user = context?.clientContext?.user;

  if (!user?.email) {
    return {
      response: Response.json(
        { error: "Please sign in using Netlify Identity." },
        { status: 401 }
      )
    };
  }

  const roles = Array.isArray(user.app_metadata?.roles)
    ? user.app_metadata.roles
    : [];

  const role = roles.includes("owner") ? "owner" : "staff";

  return {
    user: {
      email: String(user.email).toLowerCase(),
      role
    }
  };
}

export function requireOwner(user) {
  if (user.role !== "owner") {
    return Response.json(
      { error: "Owner permission required." },
      { status: 403 }
    );
  }
  return null;
}
