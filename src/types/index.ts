export type EmployeeStatus = 'Active' | 'On leave' | 'Inactive'
export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Done'
export interface Employee {
  id: string; name: string; role: string; department: string; email: string
  phone: string; status: EmployeeStatus; joined: string; location: string; initials: string; color: string
}
export interface Task {
  id: string; title: string; project: string; department: string; assignee: string
  initials: string; due: string; priority: 'High' | 'Medium' | 'Low'; status: TaskStatus
}
