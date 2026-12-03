import { Role, UserDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { deleteUser, resetPassword, updateUser } from '@/lib/actions/users.actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';

const ROLE_OPTIONS = Object.values(Role);

export default async function EditUserPage({ params }: { params: { id: string } }) {
  const user = await serverApiFetch<UserDto>(`/users/${params.id}`);

  const updateUserWithId = updateUser.bind(null, user.id);
  const deleteUserWithId = deleteUser.bind(null, user.id);
  const resetPasswordWithId = resetPassword.bind(null, user.id);

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Edit User</h1>
      <p className="text-sm text-slate-500">{user.email}</p>

      <Card>
        <form action={updateUserWithId} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" name="firstName" required defaultValue={user.firstName} />
            </div>
            <div>
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" name="lastName" required defaultValue={user.lastName} />
            </div>
          </div>
          <div>
            <Label htmlFor="role">Role</Label>
            <Select id="role" name="role" defaultValue={user.role}>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <input id="isActive" name="isActive" type="checkbox" defaultChecked={user.isActive} className="h-4 w-4" />
            <Label htmlFor="isActive">Active</Label>
          </div>
          <Button type="submit">Save Changes</Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Reset password</h2>
        <form action={resetPasswordWithId} className="flex items-end gap-2">
          <div className="flex-1">
            <Label htmlFor="password">New password</Label>
            <Input id="password" name="password" type="password" required minLength={8} />
          </div>
          <Button type="submit" variant="secondary">
            Reset Password
          </Button>
        </form>
      </Card>

      {user.isActive && (
        <Card>
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Danger zone</h2>
          <p className="mb-3 text-sm text-slate-500">Deactivating a user prevents them from signing in.</p>
          <form action={deleteUserWithId}>
            <Button type="submit" variant="danger">
              Deactivate User
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
