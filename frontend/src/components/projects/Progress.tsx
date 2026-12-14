import { type Project } from '../../types/domain'

export function Progress({ project }: { project: Project }) {
  return <div className="progress"><div className="track"><span style={{ width: project.completionPercentage + '%' }} /></div>
    <strong>{project.completionPercentage}%</strong></div>
}
