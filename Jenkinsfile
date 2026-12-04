pipeline {
    agent {
        label 'ec2-java-agent'
    }

    parameters {
        choice(
            name: 'DEPLOY_TARGET',
            choices: ['all', 'frontend'],
            description: 'Choose full application release or frontend-only deployment'
        )
        string(
            name: 'RELEASE_VERSION',
            defaultValue: '2.2.1',
            description: 'Enter release version (example: 2.2.1)'
        )
    }

    tools {
        jdk 'JDK21'
        maven 'Maven3'
    }

    environment {
        AWS_REGION = 'ap-southeast-2'
        ECR_REGISTRY = '828874705664.dkr.ecr.ap-southeast-2.amazonaws.com'

        HELLO_ECR_REPOSITORY = 'hello-service'
        USER_ECR_REPOSITORY = 'user-service'
        FRONTEND_ECR_REPOSITORY = 'frontend'

        GITHUB_REPO = 'swapnil641/java-microservice'
        GITHUB_BRANCH = 'dev'

        S3_BUCKET = 'java-microservice-artifacts-2026-290952'
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Source code is checked out on the EC2 agent'
            }
        }

        stage('Verify Build Environment') {
            steps {
                sh '''
                    set -e

                    echo "Checking Java..."
                    java -version

                    echo "Checking Maven..."
                    mvn -version

                    echo "Checking Node.js..."
                    node --version || true

                    echo "Checking Docker..."
                    docker --version
                    docker info

                    echo "Checking AWS CLI..."
                    aws --version

                    echo "Checking Python..."
                    python3 --version

                    echo "Environment verification successful!"
                '''
            }
        }

        stage('Validate and Set Version') {
            steps {
                script {
                    env.APP_VERSION = params.RELEASE_VERSION.trim()

                    if (!(env.APP_VERSION ==~ /^[0-9]+\.[0-9]+\.[0-9]+$/)) {
                        error('Invalid version! Use format like 2.2.1')
                    }

                    echo "Application Version: ${env.APP_VERSION}"
                }

                sh '''
                    set -e

                    if [ "$DEPLOY_TARGET" = "all" ]; then
                        mvn -B versions:set \
                          -DnewVersion="$APP_VERSION" \
                          -DgenerateBackupPoms=false \
                          -DprocessAllModules=true

                        echo "Project versions updated successfully!"
                    else
                        echo "Frontend-only release: skipping Maven version updates."
                    fi
                '''
            }
        }

        stage('Build and Test All Services') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                sh '''
                    set -e

                    mvn clean verify

                    echo "All Java services built and tested successfully!"
                '''
            }
        }

        stage('Verify Service JARs') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                sh '''
                    set -e

                    HELLO_JAR="hello-service/target/hello-service-${APP_VERSION}.jar"
                    USER_JAR="user-service/target/user-service-${APP_VERSION}.jar"

                    test -f "$HELLO_JAR"
                    test -f "$USER_JAR"

                    echo "Hello Service JAR:"
                    ls -lh "$HELLO_JAR"

                    echo "User Service JAR:"
                    ls -lh "$USER_JAR"
                '''
            }
        }

        stage('Archive Service JARs') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                archiveArtifacts(
                    artifacts: 'hello-service/target/*.jar,user-service/target/*.jar',
                    fingerprint: true
                )
            }
        }

        stage('Upload Service JARs to S3') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                sh '''
                    set -e

                    HELLO_JAR="hello-service/target/hello-service-${APP_VERSION}.jar"
                    USER_JAR="user-service/target/user-service-${APP_VERSION}.jar"

                    aws s3 cp \
                      "$HELLO_JAR" \
                      "s3://${S3_BUCKET}/hello-service/${APP_VERSION}/hello-service-${APP_VERSION}.jar" \
                      --region "$AWS_REGION" \
                      --only-show-errors

                    aws s3 cp \
                      "$USER_JAR" \
                      "s3://${S3_BUCKET}/user-service/${APP_VERSION}/user-service-${APP_VERSION}.jar" \
                      --region "$AWS_REGION" \
                      --only-show-errors

                    echo "Both service JARs uploaded to S3!"
                '''
            }
        }

        stage('Verify ECR Repositories') {
            steps {
                sh '''
                    set -e

                    if [ "$DEPLOY_TARGET" = "frontend" ]; then
                        aws ecr describe-repositories \
                          --repository-names "$FRONTEND_ECR_REPOSITORY" \
                          --region "$AWS_REGION"
                    else
                        aws ecr describe-repositories \
                          --repository-names \
                          "$HELLO_ECR_REPOSITORY" \
                          "$USER_ECR_REPOSITORY" \
                          "$FRONTEND_ECR_REPOSITORY" \
                          --region "$AWS_REGION"
                    fi

                    if [ "$DEPLOY_TARGET" = "frontend" ]; then
                        echo "Frontend ECR repository exists!"
                    else
                        echo "All three ECR repositories exist!"
                    fi
                '''
            }
        }

        stage('Login to Amazon ECR') {
            steps {
                sh '''
                    set -e

                    aws ecr get-login-password \
                      --region "$AWS_REGION" |
                    docker login \
                      --username AWS \
                      --password-stdin \
                      "$ECR_REGISTRY"

                    echo "ECR login successful!"
                '''
            }
        }

        stage('Build Hello Service Docker Image') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                sh '''
                    set -e

                    docker build \
                      --build-arg APP_VERSION="$APP_VERSION" \
                      -f hello-service/Dockerfile \
                      -t "$ECR_REGISTRY/$HELLO_ECR_REPOSITORY:$APP_VERSION" \
                      .

                    echo "Hello Service Docker image built!"
                '''
            }
        }

        stage('Build User Service Docker Image') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                sh '''
                    set -e

                    docker build \
                      --build-arg APP_VERSION="$APP_VERSION" \
                      -f user-service/Dockerfile \
                      -t "$ECR_REGISTRY/$USER_ECR_REPOSITORY:$APP_VERSION" \
                      .

                    echo "User Service Docker image built!"
                '''
            }
        }

        stage('Build Frontend Docker Image') {
            steps {
                sh '''
                    set -e

                    docker build \
                      -f frontend/Dockerfile \
                      -t "$ECR_REGISTRY/$FRONTEND_ECR_REPOSITORY:$APP_VERSION" \
                      .

                    echo "React Frontend Docker image built!"
                '''
            }
        }

        stage('Push Docker Images to ECR') {
            steps {
                sh '''
                    set -e

                    if [ "$DEPLOY_TARGET" = "frontend" ]; then
                        docker push \
                          "$ECR_REGISTRY/$FRONTEND_ECR_REPOSITORY:$APP_VERSION"

                        echo "Frontend image pushed to ECR."
                    else
                        docker push \
                          "$ECR_REGISTRY/$HELLO_ECR_REPOSITORY:$APP_VERSION"

                        docker push \
                          "$ECR_REGISTRY/$USER_ECR_REPOSITORY:$APP_VERSION"

                        docker push \
                          "$ECR_REGISTRY/$FRONTEND_ECR_REPOSITORY:$APP_VERSION"

                        echo "All three Docker images pushed to ECR!"
                    fi
                '''
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([
                    sshUserPrivateKey(
                        credentialsId: 'java-microservice-ssh-key',
                        keyFileVariable: 'SSH_KEY_FILE',
                        usernameVariable: 'SSH_USER'
                    ),
                    string(
                        credentialsId: 'github-release-token',
                        variable: 'GITHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set -e

                        echo "Starting Kubernetes deployment..."

                        bash scripts/deploy-kubernetes.sh
                    '''
                }
            }
        }

        // Dynamically discover the current control-plane public IP.
        stage('Discover Frontend URL') {
            steps {
                script {
                    def controlPlanePublicIp = sh(
                        script: '''
                            set -e

                            aws ec2 describe-instances \
                              --region "$AWS_REGION" \
                              --filters \
                                "Name=tag:Name,Values=kube-control-plane" \
                                "Name=instance-state-name,Values=running" \
                              --query 'Reservations[].Instances[].PublicIpAddress' \
                              --output text
                        ''',
                        returnStdout: true
                    ).trim()

                    if (!controlPlanePublicIp ||
                        controlPlanePublicIp == 'None' ||
                        controlPlanePublicIp.split().length != 1) {
                        error('Could not find exactly one running kube-control-plane instance with a public IP.')
                    }

                    env.FRONTEND_URL =
                        "http://${controlPlanePublicIp}:30080/"

                    echo "Discovered control-plane IP: ${controlPlanePublicIp}"
                    echo "Frontend URL: ${env.FRONTEND_URL}"
                }
            }
        }

        stage('Create GitHub Release and Upload JARs') {
            when {
                expression { params.DEPLOY_TARGET == 'all' }
            }
            steps {
                withCredentials([
                    string(
                        credentialsId: 'github-release-token',
                        variable: 'GITHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set -e

                        python3 - <<'PY'
import json
import os
import urllib.error
import urllib.parse
import urllib.request

repo = os.environ["GITHUB_REPO"]
version = os.environ["APP_VERSION"]
branch = os.environ["GITHUB_BRANCH"]
token = os.environ["GITHUB_TOKEN"]

api = f"https://api.github.com/repos/{repo}"
tag = version


def request(url, method="GET", data=None,
            content_type="application/json"):

    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    if data is not None:
        headers["Content-Type"] = content_type

    req = urllib.request.Request(
        url,
        data=data,
        headers=headers,
        method=method
    )

    with urllib.request.urlopen(req, timeout=60) as response:
        body = response.read()
        return json.loads(body) if body else {}


# Find or create the GitHub Release.
tag_url = (
    f"{api}/releases/tags/"
    f"{urllib.parse.quote(tag, safe='')}"
)

try:
    release = request(tag_url)
    print(f"Release {tag} already exists.")

except urllib.error.HTTPError as error:

    if error.code != 404:
        raise

    payload = {
        "tag_name": tag,
        "target_commitish": branch,
        "name": f"Java Microservices {tag}",
        "generate_release_notes": True
    }

    release = request(
        f"{api}/releases",
        method="POST",
        data=json.dumps(payload).encode("utf-8")
    )

    print(f"Created GitHub Release {tag}")


release_id = release["id"]


# Upload both service JARs.
artifacts = [
    (
        f"hello-service/target/hello-service-{version}.jar",
        f"hello-service-{version}.jar"
    ),
    (
        f"user-service/target/user-service-{version}.jar",
        f"user-service-{version}.jar"
    )
]


# Get existing release assets.
assets = request(
    f"{api}/releases/{release_id}/assets"
)


for jar_path, jar_name in artifacts:

    if not os.path.isfile(jar_path):
        raise FileNotFoundError(jar_path)

    # Remove an existing asset with the same filename.
    for asset in assets:

        if asset["name"] == jar_name:

            request(
                f"{api}/releases/assets/{asset['id']}",
                method="DELETE"
            )

            print(f"Removed previous asset: {jar_name}")

    upload_url = (
        f"https://uploads.github.com/repos/{repo}/releases/"
        f"{release_id}/assets?name={urllib.parse.quote(jar_name)}"
    )

    with open(jar_path, "rb") as jar:

        request(
            upload_url,
            method="POST",
            data=jar.read(),
            content_type="application/java-archive"
        )

    print(f"Uploaded {jar_name}")


print(f"GitHub Release completed: {tag}")
PY
                    '''
                }
            }
        }
    }

    post {

        success {
            script {
                echo "Java Microservices pipeline ${env.APP_VERSION} completed successfully!"

                def deploymentDetails

                if (params.DEPLOY_TARGET == 'frontend') {
                    deploymentDetails = """
                        <h3>Frontend Deployment</h3>

                        <p><b>Status:</b> Frontend deployed successfully.</p>

                        <p>
                            <b>Frontend URL:</b>
                            <a href="${env.FRONTEND_URL}">
                                Open DevFlow Dashboard
                            </a>
                        </p>

                        <p>
                            <b>Frontend Image:</b><br>
                            ${env.ECR_REGISTRY}/${env.FRONTEND_ECR_REPOSITORY}:${env.APP_VERSION}
                        </p>

                        <p><b>Backend Services:</b> Unchanged</p>
                        <p><b>Ingress:</b> Unchanged</p>
                        <p><b>S3 JAR Upload:</b> Skipped (frontend-only deployment)</p>
                    """
                } else {
                    deploymentDetails = """
                        <h3>Full Application Deployment</h3>

                        <p><b>Hello Service:</b> Deployed</p>
                        <p><b>User Service:</b> Deployed</p>
                        <p><b>Frontend:</b> Deployed</p>

                        <p>
                            <b>Frontend URL:</b>
                            <a href="${env.FRONTEND_URL}">
                                Open DevFlow Dashboard
                            </a>
                        </p>

                        <p><b>S3:</b> Both service JARs uploaded successfully.</p>

                        <p>
                            <a href="https://github.com/${env.GITHUB_REPO}/releases/tag/${env.APP_VERSION}">
                                View GitHub Release
                            </a>
                        </p>
                    """
                }

                emailext(
                    to: 'swapnilpawar641@gmail.com',
                    subject: "SUCCESS: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                    mimeType: 'text/html',
                    body: """
                        <html>
                        <body>
                            <h2 style="color:green;">
                                Pipeline Successful!
                            </h2>

                            <p><b>Project:</b> Java Microservices</p>
                            <p><b>Build:</b> ${env.BUILD_NUMBER}</p>
                            <p><b>Version:</b> ${env.APP_VERSION}</p>
                            <p><b>Deployment Target:</b> ${params.DEPLOY_TARGET}</p>

                            ${deploymentDetails}

                            <hr>

                            <p>
                                <a href="${env.BUILD_URL}">
                                    View Jenkins Build
                                </a>
                            </p>
                        </body>
                        </html>
                    """
                )
            }
        }

        failure {
            echo 'Java Microservices pipeline failed!'

            emailext(
                to: 'swapnilpawar641@gmail.com',
                subject: "FAILURE: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                mimeType: 'text/html',
                body: """
                    <html>
                    <body>
                        <h2 style="color:red;">Pipeline Failed!</h2>

                        <p><b>Project:</b> Java Microservices</p>
                        <p><b>Job:</b> ${env.JOB_NAME}</p>
                        <p><b>Build Number:</b> ${env.BUILD_NUMBER}</p>
                        <p><b>Version:</b> ${env.APP_VERSION ?: 'Not available'}</p>

                        <p>
                            <a href="${env.BUILD_URL}console">
                                View Jenkins Console Output
                            </a>
                        </p>
                    </body>
                    </html>
                """
            )
        }

        always {
            sh 'docker logout "$ECR_REGISTRY" || true'

            echo 'Pipeline execution finished.'
        }
    }
}
