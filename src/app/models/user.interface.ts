export interface User {
  uid: number;
  name: string;
  email: string;
  username?: string;
}

export interface UserInfo {
  id?: string;
  sub?: string;
  name: string;
  email: string;
  username: string;
  avatar?: string;
}