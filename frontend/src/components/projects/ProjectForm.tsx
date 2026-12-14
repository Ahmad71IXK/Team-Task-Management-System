import { useNavigate } from 'react-router-dom'
import { type Project, type ProjectDetail } from '../../types/domain'
import { request } from '../../services/http'
import { useWrite } from '../../hooks/useWrite'
import { Failure } from '../common/Feedback'
import { Modal } from '../common/Modal'
import { FormActions } from '../common/FormActions'

export function ProjectForm({ project, close }: { project?: Project; close: () => void }) {
  const navigate = useNavigate()
  const save = useWrite<ProjectDetail, FormData>(data =>
    request(project ? '/projects/' + project.id : '/projects', project ? 'PATCH' : 'POST', Object.fromEntries(data)),
    result => { close(); if (!project) navigate('/projects/' + result.id) })
  return <Modal title={project ? 'Edit project' : 'New project'} close={close} busy={save.isPending}>
    <form className="form" onSubmit={e => {
      e.preventDefault()
      if (!save.isPending) save.mutate(new FormData(e.currentTarget))
    }}>
      <label>Project name<input name="name" required pattern=".*\S.*" maxLength={120} defaultValue={project?.name}/></label>
      <label>Description<textarea name="description" rows={4} maxLength={5000} defaultValue={project?.description} placeholder="Optional"/></label>
      {save.error && <Failure error={save.error}/>}
      <FormActions busy={save.isPending} close={close} label={project ? 'Save changes' : 'Create project'}/>
    </form>
  </Modal>
}
