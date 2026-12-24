pipeline {
    agent any

    environment {
        IMAGE_NAME = "wanderlust"
        IMAGE_TAG = "latest"
    }

    stages {

        stage('Install Dependencies') {
            steps {
                bat 'npm ci'
            }
        }

        stage('Security Scan') {
            steps {
                catchError(buildResult: 'SUCCESS', stageResult: 'UNSTABLE') {
                    bat 'npm audit --audit-level=high'
                }
            }
        }

        stage('Application Check') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat 'node --check app.js'
                bat 'docker compose config'
            }
        }

        stage('Docker Build') {
            steps {
                bat 'docker build -t %IMAGE_NAME%:%IMAGE_TAG% .'
            }
        }

        stage('Docker Push') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-creds',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )
                ]) {

                    bat '''
                    docker login -u %DOCKER_USER% -p %DOCKER_PASS%
                    if errorlevel 1 exit /b 1

                    docker tag %IMAGE_NAME%:%IMAGE_TAG% %DOCKER_USER%/%IMAGE_NAME%:%IMAGE_TAG%
                    if errorlevel 1 exit /b 1

                    docker push %DOCKER_USER%/%IMAGE_NAME%:%IMAGE_TAG%
                    if errorlevel 1 exit /b 1

                    docker logout
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                bat '''
                if not defined ATLASDB_URL (
                    echo ATLASDB_URL is missing. Configure it in Jenkins.
                    exit /b 1
                )
                if not defined SECRET (
                    echo SECRET is missing. Configure it in Jenkins.
                    exit /b 1
                )

                docker compose pull
                if errorlevel 1 exit /b 1

                docker compose up -d --build --force-recreate --scale app=3
                if errorlevel 1 exit /b 1

                docker compose ps
                '''
            }
        }

        stage('Success') {
            steps {
                echo '========================================='
                echo ' Wanderlust Docker Image Uploaded!'
                echo ' Image : %IMAGE_NAME%:%IMAGE_TAG%'
                echo ' Docker Hub Push Successful!'
                echo ' Deployed with 3 replicas behind Nginx!'
                echo '========================================='
            }
        }
    }

    post {
        success {
            echo 'Pipeline completed successfully.'
        }

        unstable {
            echo 'Pipeline completed with security warnings (npm audit).'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins Console Output.'
        }

        always {
            cleanWs()
        }
    }
}