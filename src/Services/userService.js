// User service helpers for fetching user records.
import { getUserById, getUsers } from "../api/itsApi";

export async function fetchUserDetailsById(userId, config) {
  return getUserById(userId, config);
}

export async function fetchAllUsers(config) {
  return getUsers(config);
}
