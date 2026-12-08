export type ApprovalStatus = "pending" | "approved" | "rejected";

export type Profile = {
  id: string;
  display_name: string;
  created_at: string;
  approval_status?: ApprovalStatus;
  is_admin?: boolean;
};

export type Team = {
  id: string;
  name: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
};

export type TeamMember = {
  id: string;
  team_id: string;
  user_id: string;
  role: "owner" | "member";
  created_at: string;
  profile?: Profile;
};

export type LootPoint = {
  id: string;
  team_id: string;
  name: string;
  duration_seconds: number;
  looted_at: string | null;
  looted_by: string | null;
  created_at: string;
  looter?: Profile | null;
};

export type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  requester?: Profile | null;
  addressee?: Profile | null;
};
