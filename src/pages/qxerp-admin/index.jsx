import React, { Component } from 'react';
import { Route, Switch, Redirect } from 'react-router-dom';
import Dashboard from './Dashboard';
import Settings from './Settings';
import About from './About';
import './qxerp-admin.less';

export default class QxerpAdmin extends Component {
    render() {
        return (
            <div className="qxerp-admin">
                <Switch>
                    <Route path="/qxerp-admin/dashboard" component={Dashboard} />
                    <Route path="/qxerp-admin/settings" component={Settings} />
                    <Route path="/qxerp-admin/about" component={About} />
                    <Redirect from="/qxerp-admin" to="/qxerp-admin/dashboard" exact />
                </Switch>
            </div>
        );
    }
}