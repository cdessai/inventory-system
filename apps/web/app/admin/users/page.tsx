import Link from 'next/link';
import { UserDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Button } from '@/components/ui/button';

export default async function UsersPage() {
  const users = await serverApiFetch<UserDto[]>('/users');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500">{users.length} users</p>
        </div>
        <Link href="/admin/users/new">
          <Button variant="primary">New User</Button>
        </Link>
      </div>

      <Table>
        <Thead>
          <Th>Email</Th>
          <Th>Name</Th>
          <Th>Role</Th>
          <Th>Status</Th>
        </Thead>
        <tbody>
          {users.map((user) => (
            <Tr key={user.id}>
              <Td>
                <Link href={`/admin/users/${user.id}/edit`} className="text-emerald-700 hover:underline">
                  {user.email}
                </Link>
              </Td>
              <Td>
                {user.firstName} {user.lastName}
              </Td>
              <Td>{user.role}</Td>
              <Td>
                <span className={user.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </span>
              </Td>
            </Tr>
          ))}
          {users.length === 0 && (
            <Tr>
              <Td className="text-slate-500">No users found.</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
            </Tr>
          )}
        </tbody>
      </Table>
    </div>
  );
}
